import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { voidEntriesFor } from '../ledger/postingService'
import { postPaymentEntry } from '../ledger/documentPosting'
import type { Invoice, Payment } from '../../shared/types'
import { deriveStatus, round2 } from './invoices'

export interface PaymentInput {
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

// Extracted so mobilePayments.ts's "mark completed" action can record a
// payment through the exact same path a manually-entered one takes
// (insert, recalc the invoice, post to the GL) - one place that creates an
// invoice payment, not two that could drift apart.
export function recordInvoicePayment(db: ReturnType<typeof openCompanyDb>, input: PaymentInput): Payment {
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
    return recordInvoicePayment(db, input)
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
