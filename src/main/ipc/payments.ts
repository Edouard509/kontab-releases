import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { cashRoleFor, postEntry, resolveAccountId, voidEntriesFor } from '../ledger/postingService'
import type { Invoice, Payment } from '../../shared/types'
import { deriveStatus, round2 } from './invoices'

interface PaymentInput {
  invoice_id: string
  date: string
  amount: number
  currency: string
  exchange_rate: number
  method: Payment['method']
  reference?: string | null
  notes?: string | null
}

function recalcInvoice(db: ReturnType<typeof openCompanyDb>, invoiceId: string): void {
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId) as Invoice
  if (!invoice) return
  const paidRow = db
    .prepare('SELECT COALESCE(SUM(amount), 0) as paid FROM payments WHERE invoice_id = ?')
    .get(invoiceId) as { paid: number }
  const amountPaid = round2(paidRow.paid)
  const status = deriveStatus(invoice.total, amountPaid, invoice.due_date, undefined)
  db.prepare(
    "UPDATE invoices SET amount_paid = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(amountPaid, status, invoiceId)
}

// Dr Cash/Bank (by method + currency, see cashRoleFor) / Cr Accounts
// Receivable. Invoice-level posting (postInvoiceEntry in invoices.ts)
// doesn't depend on amount_paid, so a payment only ever needs to post or
// void its own entry - the invoice's entry is untouched.
function postPaymentEntry(db: ReturnType<typeof openCompanyDb>, paymentId: string): void {
  const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(paymentId) as Payment | undefined
  if (!payment) {
    voidEntriesFor(db, 'payment', paymentId)
    return
  }
  postEntry(db, {
    entryDate: payment.date,
    memo: 'Peman fakti',
    sourceType: 'payment',
    sourceId: paymentId,
    lines: [
      {
        accountId: resolveAccountId(db, cashRoleFor(payment.method, payment.currency)),
        currency: payment.currency,
        exchangeRate: payment.exchange_rate,
        debit: payment.amount,
        credit: 0
      },
      {
        accountId: resolveAccountId(db, 'accounts_receivable'),
        contactId: payment.contact_id,
        currency: payment.currency,
        exchangeRate: payment.exchange_rate,
        debit: 0,
        credit: payment.amount
      }
    ]
  })
}

export function registerPaymentHandlers(): void {
  ipcMain.handle('payments:listForInvoice', (_e, companyId: string, invoiceId: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM payments WHERE invoice_id = ? ORDER BY date').all(invoiceId) as Payment[]
  })

  ipcMain.handle('payments:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db
      .prepare(
        `SELECT p.*, c.name as contact_name, i.number as invoice_number FROM payments p
         LEFT JOIN contacts c ON c.id = p.contact_id
         LEFT JOIN invoices i ON i.id = p.invoice_id
         ORDER BY p.date DESC`
      )
      .all()
  })

  ipcMain.handle('payments:create', (_e, companyId: string, input: PaymentInput) => {
    const db = openCompanyDb(companyId)
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(input.invoice_id) as Invoice
    const id = randomUUID()
    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO payments (id, invoice_id, contact_id, date, amount, currency, exchange_rate, method, reference, notes)
         VALUES (@id, @invoice_id, @contact_id, @date, @amount, @currency, @exchange_rate, @method, @reference, @notes)`
      ).run({
        id,
        invoice_id: input.invoice_id,
        contact_id: invoice?.contact_id ?? null,
        date: input.date,
        amount: input.amount,
        currency: input.currency,
        exchange_rate: input.exchange_rate,
        method: input.method,
        reference: input.reference ?? null,
        notes: input.notes ?? null
      })
      recalcInvoice(db, input.invoice_id)
      postPaymentEntry(db, id)
    })
    tx()
    return db.prepare('SELECT * FROM payments WHERE id = ?').get(id) as Payment
  })

  ipcMain.handle('payments:delete', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(id) as Payment | undefined
    const tx = db.transaction(() => {
      voidEntriesFor(db, 'payment', id)
      db.prepare('DELETE FROM payments WHERE id = ?').run(id)
      if (payment?.invoice_id) recalcInvoice(db, payment.invoice_id)
    })
    tx()
    return true
  })
}
