import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { postEntry, resolveAccountId, voidEntriesFor, type PostingLine } from '../ledger/postingService'
import type { Account, Invoice, InvoiceItem, InvoiceWithItems, TaxRate } from '../../shared/types'

interface InvoiceItemInput {
  description: string
  quantity: number
  unit_price: number
  account_id?: string | null
  tax_rate_id?: string | null
}

interface InvoiceInput {
  contact_id: string
  issue_date: string
  due_date?: string | null
  currency: string
  exchange_rate: number
  notes?: string | null
  terms?: string | null
  status?: Invoice['status']
  items: InvoiceItemInput[]
}

function computeTotals(
  db: ReturnType<typeof openCompanyDb>,
  items: InvoiceItemInput[]
): { subtotal: number; taxAmount: number; total: number; lineAmounts: number[] } {
  const taxRates = db.prepare('SELECT * FROM tax_rates').all() as TaxRate[]
  const taxMap = new Map(taxRates.map((t) => [t.id, t.rate]))
  let subtotal = 0
  let taxAmount = 0
  const lineAmounts: number[] = []
  for (const item of items) {
    const lineAmount = round2(item.quantity * item.unit_price)
    lineAmounts.push(lineAmount)
    subtotal += lineAmount
    if (item.tax_rate_id) {
      const rate = taxMap.get(item.tax_rate_id) ?? 0
      taxAmount += round2(lineAmount * (rate / 100))
    }
  }
  subtotal = round2(subtotal)
  taxAmount = round2(taxAmount)
  const total = round2(subtotal + taxAmount)
  return { subtotal, taxAmount, total, lineAmounts }
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function deriveStatus(total: number, amountPaid: number, dueDate: string | null, explicit?: Invoice['status']): Invoice['status'] {
  if (explicit === 'draft' || explicit === 'void') return explicit
  if (amountPaid >= total && total > 0) return 'paid'
  if (amountPaid > 0 && amountPaid < total) return 'partial'
  if (dueDate && new Date(dueDate).getTime() < Date.now() && amountPaid < total) return 'overdue'
  return explicit === 'sent' ? 'sent' : 'sent'
}

function nextInvoiceNumber(db: ReturnType<typeof openCompanyDb>): string {
  const prefixRow = db.prepare("SELECT value FROM settings WHERE key = 'invoice_prefix'").get() as
    | { value: string }
    | undefined
  const nextRow = db.prepare("SELECT value FROM settings WHERE key = 'next_invoice_number'").get() as
    | { value: string }
    | undefined
  const prefix = prefixRow?.value ?? 'FAK'
  const next = Number(nextRow?.value ?? '1')
  db.prepare(
    `INSERT INTO settings (key, value) VALUES ('next_invoice_number', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(String(next + 1))
  return `${prefix}-${String(next).padStart(4, '0')}`
}

// Dr Accounts Receivable (total) / Cr Income accounts (per line, subtotal
// portion) / Cr TCA Collected (tax portion). A draft or void invoice posts
// nothing (and un-posts whatever was there before, e.g. an edit that moved
// a sent invoice back to draft). Line items without an explicit income
// account fall back to accounts.subtype 'sales', same fallback reports.ts
// already used before any of this existed.
function postInvoiceEntry(db: ReturnType<typeof openCompanyDb>, invoiceId: string): void {
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId) as Invoice | undefined
  if (!invoice) return
  if (invoice.status === 'draft' || invoice.status === 'void') {
    voidEntriesFor(db, 'invoice', invoiceId)
    return
  }

  const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoiceId) as InvoiceItem[]
  const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
  const accountMap = new Map(accounts.map((a) => [a.id, a]))
  const fallbackIncome = accounts.find((a) => a.subtype === 'sales')

  const incomeTotals = new Map<string, number>()
  for (const item of items) {
    const acc = (item.account_id ? accountMap.get(item.account_id) : undefined) ?? fallbackIncome
    if (!acc) continue
    incomeTotals.set(acc.id, round2((incomeTotals.get(acc.id) ?? 0) + item.amount))
  }

  const lines: PostingLine[] = [
    {
      accountId: resolveAccountId(db, 'accounts_receivable'),
      contactId: invoice.contact_id,
      currency: invoice.currency,
      exchangeRate: invoice.exchange_rate,
      debit: invoice.total,
      credit: 0
    }
  ]
  for (const [accountId, amount] of incomeTotals) {
    lines.push({ accountId, currency: invoice.currency, exchangeRate: invoice.exchange_rate, debit: 0, credit: amount })
  }
  if (invoice.tax_amount) {
    lines.push({
      accountId: resolveAccountId(db, 'tca_collected'),
      currency: invoice.currency,
      exchangeRate: invoice.exchange_rate,
      debit: 0,
      credit: invoice.tax_amount
    })
  }

  postEntry(db, {
    entryDate: invoice.issue_date,
    memo: `Facture ${invoice.number}`,
    sourceType: 'invoice',
    sourceId: invoiceId,
    lines
  })
}

export function refreshOverdueStatuses(db: ReturnType<typeof openCompanyDb>): void {
  const today = new Date().toISOString().slice(0, 10)
  db.prepare(
    `UPDATE invoices SET status = 'overdue', updated_at = datetime('now')
     WHERE status IN ('sent','partial') AND due_date IS NOT NULL AND due_date < ? AND amount_paid < total`
  ).run(today)
}

export function registerInvoiceHandlers(): void {
  ipcMain.handle('invoices:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    refreshOverdueStatuses(db)
    const invoices = db
      .prepare(
        `SELECT i.*, c.name as contact_name FROM invoices i
         JOIN contacts c ON c.id = i.contact_id
         ORDER BY i.issue_date DESC, i.created_at DESC`
      )
      .all() as (Invoice & { contact_name: string })[]
    return invoices
  })

  ipcMain.handle('invoices:get', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as Invoice | undefined
    if (!invoice) return undefined
    const items = db
      .prepare('SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order')
      .all(id) as InvoiceItem[]
    const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(invoice.contact_id)
    const payments = db.prepare('SELECT * FROM payments WHERE invoice_id = ? ORDER BY date').all(id)
    const result: InvoiceWithItems = { ...invoice, items, contact: contact as never, payments: payments as never }
    return result
  })

  ipcMain.handle('invoices:create', (_e, companyId: string, input: InvoiceInput) => {
    const db = openCompanyDb(companyId)
    const { subtotal, taxAmount, total, lineAmounts } = computeTotals(db, input.items)
    const id = randomUUID()
    const number = nextInvoiceNumber(db)
    const status = deriveStatus(total, 0, input.due_date ?? null, input.status)

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO invoices
         (id, number, contact_id, issue_date, due_date, currency, exchange_rate, subtotal, tax_amount, total, amount_paid, status, notes, terms)
         VALUES (@id, @number, @contact_id, @issue_date, @due_date, @currency, @exchange_rate, @subtotal, @tax_amount, @total, 0, @status, @notes, @terms)`
      ).run({
        id,
        number,
        contact_id: input.contact_id,
        issue_date: input.issue_date,
        due_date: input.due_date ?? null,
        currency: input.currency,
        exchange_rate: input.exchange_rate,
        subtotal,
        tax_amount: taxAmount,
        total,
        status,
        notes: input.notes ?? null,
        terms: input.terms ?? null
      })

      const insertItem = db.prepare(
        `INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, account_id, tax_rate_id, amount, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      input.items.forEach((item, idx) => {
        insertItem.run(
          randomUUID(),
          id,
          item.description,
          item.quantity,
          item.unit_price,
          item.account_id ?? null,
          item.tax_rate_id ?? null,
          lineAmounts[idx],
          idx
        )
      })
      postInvoiceEntry(db, id)
    })
    tx()

    return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as Invoice
  })

  ipcMain.handle(
    'invoices:update',
    (_e, companyId: string, id: string, input: InvoiceInput) => {
      const db = openCompanyDb(companyId)
      const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as Invoice
      const { subtotal, taxAmount, total, lineAmounts } = computeTotals(db, input.items)
      const status = deriveStatus(total, existing.amount_paid, input.due_date ?? null, input.status)

      const tx = db.transaction(() => {
        db.prepare(
          `UPDATE invoices SET contact_id=@contact_id, issue_date=@issue_date, due_date=@due_date,
           currency=@currency, exchange_rate=@exchange_rate, subtotal=@subtotal, tax_amount=@tax_amount,
           total=@total, status=@status, notes=@notes, terms=@terms, updated_at=datetime('now')
           WHERE id=@id`
        ).run({
          id,
          contact_id: input.contact_id,
          issue_date: input.issue_date,
          due_date: input.due_date ?? null,
          currency: input.currency,
          exchange_rate: input.exchange_rate,
          subtotal,
          tax_amount: taxAmount,
          total,
          status,
          notes: input.notes ?? null,
          terms: input.terms ?? null
        })

        db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id)
        const insertItem = db.prepare(
          `INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, account_id, tax_rate_id, amount, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        input.items.forEach((item, idx) => {
          insertItem.run(
            randomUUID(),
            id,
            item.description,
            item.quantity,
            item.unit_price,
            item.account_id ?? null,
            item.tax_rate_id ?? null,
            lineAmounts[idx],
            idx
          )
        })
        postInvoiceEntry(db, id)
      })
      tx()

      return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as Invoice
    }
  )

  ipcMain.handle('invoices:delete', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const paymentIds = (
      db.prepare('SELECT id FROM payments WHERE invoice_id = ?').all(id) as { id: string }[]
    ).map((p) => p.id)
    const tx = db.transaction(() => {
      for (const paymentId of paymentIds) voidEntriesFor(db, 'payment', paymentId)
      voidEntriesFor(db, 'invoice', id)
      db.prepare('DELETE FROM payments WHERE invoice_id = ?').run(id)
      db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id)
      db.prepare('DELETE FROM invoices WHERE id = ?').run(id)
    })
    tx()
    return true
  })

  ipcMain.handle('invoices:setStatus', (_e, companyId: string, id: string, status: Invoice['status']) => {
    const db = openCompanyDb(companyId)
    const tx = db.transaction(() => {
      db.prepare("UPDATE invoices SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id)
      postInvoiceEntry(db, id)
    })
    tx()
    return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id) as Invoice
  })
}

export { deriveStatus, round2 }
