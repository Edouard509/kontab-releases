import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { round2 } from './invoices'
import { postEntry, resolveAccountId, voidEntriesFor, type PostingLine } from '../ledger/postingService'
import type { Account, Bill, BillItem, BillWithItems, TaxRate } from '../../shared/types'

interface BillItemInput {
  description: string
  quantity: number
  unit_price: number
  account_id?: string | null
  tax_rate_id?: string | null
}

interface BillInput {
  vendor_id: string
  bill_date: string
  due_date?: string | null
  currency: string
  exchange_rate: number
  notes?: string | null
  status?: Bill['status']
  items: BillItemInput[]
}

function computeTotals(
  db: ReturnType<typeof openCompanyDb>,
  items: BillItemInput[]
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

// Same shape as invoices.ts's deriveStatus, mapped onto BillStatus's 'open'
// in place of invoice's 'sent' - a bill doesn't get "sent", it gets entered
// as open payable the day it's recorded.
function deriveBillStatus(
  total: number,
  amountPaid: number,
  dueDate: string | null,
  explicit?: Bill['status']
): Bill['status'] {
  if (explicit === 'draft' || explicit === 'void') return explicit
  if (amountPaid >= total && total > 0) return 'paid'
  if (amountPaid > 0 && amountPaid < total) return 'partial'
  if (dueDate && new Date(dueDate).getTime() < Date.now() && amountPaid < total) return 'overdue'
  return 'open'
}

// Dr Expense accounts (per line, subtotal portion) + Dr TCA Collected (tax
// portion, as a contra-reduction) / Cr Accounts Payable (total). Kontab
// doesn't carry a separate "input VAT recoverable" asset account - TCA paid
// on a purchase nets against the same tca_collected liability account TCA
// on sales credits into, which is exactly the tcaDue = tcaCollected -
// tcaDeductible netting DgiDashboard already does at the reporting layer;
// this just makes that netting show up in the ledger too instead of only
// in that one dashboard's live SQL.
function postBillEntry(db: ReturnType<typeof openCompanyDb>, billId: string): void {
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId) as Bill | undefined
  if (!bill) return
  if (bill.status === 'draft' || bill.status === 'void') {
    voidEntriesFor(db, 'bill', billId)
    return
  }

  const items = db.prepare('SELECT * FROM bill_items WHERE bill_id = ?').all(billId) as BillItem[]
  const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
  const accountMap = new Map(accounts.map((a) => [a.id, a]))
  const fallbackExpense = accounts.find((a) => a.subtype === 'other_expense')

  const expenseTotals = new Map<string, number>()
  for (const item of items) {
    const acc = (item.account_id ? accountMap.get(item.account_id) : undefined) ?? fallbackExpense
    if (!acc) continue
    expenseTotals.set(acc.id, round2((expenseTotals.get(acc.id) ?? 0) + item.amount))
  }

  const lines: PostingLine[] = [
    {
      accountId: resolveAccountId(db, 'accounts_payable'),
      contactId: bill.vendor_id,
      currency: bill.currency,
      exchangeRate: bill.exchange_rate,
      debit: 0,
      credit: bill.total
    }
  ]
  for (const [accountId, amount] of expenseTotals) {
    lines.push({ accountId, currency: bill.currency, exchangeRate: bill.exchange_rate, debit: amount, credit: 0 })
  }
  if (bill.tax_amount) {
    lines.push({
      accountId: resolveAccountId(db, 'tca_collected'),
      currency: bill.currency,
      exchangeRate: bill.exchange_rate,
      debit: bill.tax_amount,
      credit: 0
    })
  }

  postEntry(db, {
    entryDate: bill.bill_date,
    memo: `Fakti founisè ${bill.number}`,
    sourceType: 'bill',
    sourceId: billId,
    lines
  })
}

function nextBillNumber(db: ReturnType<typeof openCompanyDb>): string {
  const prefixRow = db.prepare("SELECT value FROM settings WHERE key = 'bill_prefix'").get() as
    | { value: string }
    | undefined
  const nextRow = db.prepare("SELECT value FROM settings WHERE key = 'next_bill_number'").get() as
    | { value: string }
    | undefined
  const prefix = prefixRow?.value ?? 'FRN'
  const next = Number(nextRow?.value ?? '1')
  db.prepare(
    `INSERT INTO settings (key, value) VALUES ('next_bill_number', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(String(next + 1))
  return `${prefix}-${String(next).padStart(4, '0')}`
}

export function refreshOverdueBillStatuses(db: ReturnType<typeof openCompanyDb>): void {
  const today = new Date().toISOString().slice(0, 10)
  db.prepare(
    `UPDATE bills SET status = 'overdue', updated_at = datetime('now')
     WHERE status IN ('open','partial') AND due_date IS NOT NULL AND due_date < ? AND amount_paid < total`
  ).run(today)
}

export function registerBillHandlers(): void {
  ipcMain.handle('bills:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    refreshOverdueBillStatuses(db)
    const bills = db
      .prepare(
        `SELECT b.*, c.name as vendor_name FROM bills b
         JOIN contacts c ON c.id = b.vendor_id
         ORDER BY b.bill_date DESC, b.created_at DESC`
      )
      .all() as (Bill & { vendor_name: string })[]
    return bills
  })

  ipcMain.handle('bills:get', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(id) as Bill | undefined
    if (!bill) return undefined
    const items = db
      .prepare('SELECT * FROM bill_items WHERE bill_id = ? ORDER BY sort_order')
      .all(id) as BillItem[]
    const vendor = db.prepare('SELECT * FROM contacts WHERE id = ?').get(bill.vendor_id)
    const payments = db.prepare('SELECT * FROM bill_payments WHERE bill_id = ? ORDER BY date').all(id)
    const result: BillWithItems = { ...bill, items, vendor: vendor as never, payments: payments as never }
    return result
  })

  ipcMain.handle('bills:create', (_e, companyId: string, input: BillInput) => {
    const db = openCompanyDb(companyId)
    const { subtotal, taxAmount, total, lineAmounts } = computeTotals(db, input.items)
    const id = randomUUID()
    const number = nextBillNumber(db)
    const status = deriveBillStatus(total, 0, input.due_date ?? null, input.status)

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO bills
         (id, number, vendor_id, bill_date, due_date, currency, exchange_rate, subtotal, tax_amount, total, amount_paid, status, notes)
         VALUES (@id, @number, @vendor_id, @bill_date, @due_date, @currency, @exchange_rate, @subtotal, @tax_amount, @total, 0, @status, @notes)`
      ).run({
        id,
        number,
        vendor_id: input.vendor_id,
        bill_date: input.bill_date,
        due_date: input.due_date ?? null,
        currency: input.currency,
        exchange_rate: input.exchange_rate,
        subtotal,
        tax_amount: taxAmount,
        total,
        status,
        notes: input.notes ?? null
      })

      const insertItem = db.prepare(
        `INSERT INTO bill_items (id, bill_id, description, quantity, unit_price, account_id, tax_rate_id, amount, sort_order)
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
      postBillEntry(db, id)
    })
    tx()

    return db.prepare('SELECT * FROM bills WHERE id = ?').get(id) as Bill
  })

  ipcMain.handle('bills:update', (_e, companyId: string, id: string, input: BillInput) => {
    const db = openCompanyDb(companyId)
    const existing = db.prepare('SELECT * FROM bills WHERE id = ?').get(id) as Bill
    const { subtotal, taxAmount, total, lineAmounts } = computeTotals(db, input.items)
    const status = deriveBillStatus(total, existing.amount_paid, input.due_date ?? null, input.status)

    const tx = db.transaction(() => {
      db.prepare(
        `UPDATE bills SET vendor_id=@vendor_id, bill_date=@bill_date, due_date=@due_date,
         currency=@currency, exchange_rate=@exchange_rate, subtotal=@subtotal, tax_amount=@tax_amount,
         total=@total, status=@status, notes=@notes, updated_at=datetime('now')
         WHERE id=@id`
      ).run({
        id,
        vendor_id: input.vendor_id,
        bill_date: input.bill_date,
        due_date: input.due_date ?? null,
        currency: input.currency,
        exchange_rate: input.exchange_rate,
        subtotal,
        tax_amount: taxAmount,
        total,
        status,
        notes: input.notes ?? null
      })

      db.prepare('DELETE FROM bill_items WHERE bill_id = ?').run(id)
      const insertItem = db.prepare(
        `INSERT INTO bill_items (id, bill_id, description, quantity, unit_price, account_id, tax_rate_id, amount, sort_order)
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
      postBillEntry(db, id)
    })
    tx()

    return db.prepare('SELECT * FROM bills WHERE id = ?').get(id) as Bill
  })

  ipcMain.handle('bills:delete', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const paymentIds = (
      db.prepare('SELECT id FROM bill_payments WHERE bill_id = ?').all(id) as { id: string }[]
    ).map((p) => p.id)
    const tx = db.transaction(() => {
      for (const paymentId of paymentIds) voidEntriesFor(db, 'bill_payment', paymentId)
      voidEntriesFor(db, 'bill', id)
      db.prepare('DELETE FROM bill_payments WHERE bill_id = ?').run(id)
      db.prepare('DELETE FROM bill_items WHERE bill_id = ?').run(id)
      db.prepare('DELETE FROM bills WHERE id = ?').run(id)
    })
    tx()
    return true
  })

  ipcMain.handle('bills:setStatus', (_e, companyId: string, id: string, status: Bill['status']) => {
    const db = openCompanyDb(companyId)
    const tx = db.transaction(() => {
      db.prepare("UPDATE bills SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id)
      postBillEntry(db, id)
    })
    tx()
    return db.prepare('SELECT * FROM bills WHERE id = ?').get(id) as Bill
  })
}

export { deriveBillStatus }
