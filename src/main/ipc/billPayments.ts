import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { cashRoleFor, postEntry, resolveAccountId, voidEntriesFor } from '../ledger/postingService'
import type { Bill, BillPayment } from '../../shared/types'
import { deriveBillStatus } from './bills'
import { round2 } from './invoices'

interface BillPaymentInput {
  bill_id: string
  date: string
  amount: number
  currency: string
  exchange_rate: number
  method: BillPayment['method']
  reference?: string | null
}

function recalcBill(db: ReturnType<typeof openCompanyDb>, billId: string): void {
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId) as Bill
  if (!bill) return
  const paidRow = db
    .prepare('SELECT COALESCE(SUM(amount), 0) as paid FROM bill_payments WHERE bill_id = ?')
    .get(billId) as { paid: number }
  const amountPaid = round2(paidRow.paid)
  const status = deriveBillStatus(bill.total, amountPaid, bill.due_date, undefined)
  db.prepare(
    "UPDATE bills SET amount_paid = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(amountPaid, status, billId)
}

// Dr Accounts Payable / Cr Cash/Bank (by method + currency, see
// cashRoleFor) - the AP mirror of postPaymentEntry in payments.ts.
function postBillPaymentEntry(db: ReturnType<typeof openCompanyDb>, paymentId: string): void {
  const payment = db.prepare('SELECT * FROM bill_payments WHERE id = ?').get(paymentId) as
    | BillPayment
    | undefined
  if (!payment) {
    voidEntriesFor(db, 'bill_payment', paymentId)
    return
  }
  postEntry(db, {
    entryDate: payment.date,
    memo: 'Peman founisè',
    sourceType: 'bill_payment',
    sourceId: paymentId,
    lines: [
      {
        accountId: resolveAccountId(db, 'accounts_payable'),
        currency: payment.currency,
        exchangeRate: payment.exchange_rate,
        debit: payment.amount,
        credit: 0
      },
      {
        accountId: resolveAccountId(db, cashRoleFor(payment.method, payment.currency)),
        currency: payment.currency,
        exchangeRate: payment.exchange_rate,
        debit: 0,
        credit: payment.amount
      }
    ]
  })
}

export function registerBillPaymentHandlers(): void {
  ipcMain.handle('billPayments:listForBill', (_e, companyId: string, billId: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM bill_payments WHERE bill_id = ? ORDER BY date').all(billId) as BillPayment[]
  })

  ipcMain.handle('billPayments:create', (_e, companyId: string, input: BillPaymentInput) => {
    const db = openCompanyDb(companyId)
    const id = randomUUID()
    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO bill_payments (id, bill_id, date, amount, currency, exchange_rate, method, reference)
         VALUES (@id, @bill_id, @date, @amount, @currency, @exchange_rate, @method, @reference)`
      ).run({
        id,
        bill_id: input.bill_id,
        date: input.date,
        amount: input.amount,
        currency: input.currency,
        exchange_rate: input.exchange_rate,
        method: input.method,
        reference: input.reference ?? null
      })
      recalcBill(db, input.bill_id)
      postBillPaymentEntry(db, id)
    })
    tx()
    return db.prepare('SELECT * FROM bill_payments WHERE id = ?').get(id) as BillPayment
  })

  ipcMain.handle('billPayments:delete', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const payment = db.prepare('SELECT * FROM bill_payments WHERE id = ?').get(id) as BillPayment | undefined
    const tx = db.transaction(() => {
      voidEntriesFor(db, 'bill_payment', id)
      db.prepare('DELETE FROM bill_payments WHERE id = ?').run(id)
      if (payment?.bill_id) recalcBill(db, payment.bill_id)
    })
    tx()
    return true
  })
}
