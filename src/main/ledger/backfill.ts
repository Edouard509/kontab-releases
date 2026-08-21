// Runs once per company-db open, right after seeding (same choke point
// seed.ts already uses to reach a company database created before a given
// phase). Needed because Phase 6 makes reports.ts read straight from the
// ledger: any invoice/bill/expense/payment that predates Phase 5/6 has no
// journal_entries row yet, and would otherwise silently vanish from every
// report the moment this update reaches an existing company database.
//
// Best-effort by design, not one all-or-nothing transaction: a single
// document that can't post (e.g. a company database old enough to be
// missing a system_account_links role - see postingService.ts's
// resolveAccountId) logs and is skipped rather than blocking every other
// document from posting, or blocking the app from opening at all.
import type { openCompanyDb } from '../db/company'
import {
  postBillEntry,
  postBillPaymentEntry,
  postExpenseEntry,
  postInvoiceEntry,
  postPaymentEntry,
  postPayrollRunEntry
} from './documentPosting'

function backfillOne(label: string, id: string, post: () => void): void {
  try {
    post()
  } catch (err) {
    console.error(`[ledger backfill] failed to post ${label} ${id}:`, err)
  }
}

export function backfillLedger(db: ReturnType<typeof openCompanyDb>): void {
  const missingInvoices = db
    .prepare(
      `SELECT i.id FROM invoices i
       LEFT JOIN journal_entries je ON je.source_type = 'invoice' AND je.source_id = i.id
       WHERE je.id IS NULL AND i.status != 'draft' AND i.status != 'void'`
    )
    .all() as { id: string }[]
  for (const row of missingInvoices) backfillOne('invoice', row.id, () => postInvoiceEntry(db, row.id))

  const missingPayments = db
    .prepare(
      `SELECT p.id FROM payments p
       LEFT JOIN journal_entries je ON je.source_type = 'payment' AND je.source_id = p.id
       WHERE je.id IS NULL`
    )
    .all() as { id: string }[]
  for (const row of missingPayments) backfillOne('payment', row.id, () => postPaymentEntry(db, row.id))

  const missingBills = db
    .prepare(
      `SELECT b.id FROM bills b
       LEFT JOIN journal_entries je ON je.source_type = 'bill' AND je.source_id = b.id
       WHERE je.id IS NULL AND b.status != 'draft' AND b.status != 'void'`
    )
    .all() as { id: string }[]
  for (const row of missingBills) backfillOne('bill', row.id, () => postBillEntry(db, row.id))

  const missingBillPayments = db
    .prepare(
      `SELECT bp.id FROM bill_payments bp
       LEFT JOIN journal_entries je ON je.source_type = 'bill_payment' AND je.source_id = bp.id
       WHERE je.id IS NULL`
    )
    .all() as { id: string }[]
  for (const row of missingBillPayments) backfillOne('bill_payment', row.id, () => postBillPaymentEntry(db, row.id))

  const missingExpenses = db
    .prepare(
      `SELECT e.id FROM expenses e
       LEFT JOIN journal_entries je ON je.source_type = 'expense' AND je.source_id = e.id
       WHERE je.id IS NULL`
    )
    .all() as { id: string }[]
  for (const row of missingExpenses) backfillOne('expense', row.id, () => postExpenseEntry(db, row.id))

  const missingPayrollRuns = db
    .prepare(
      `SELECT r.id FROM payroll_runs r
       LEFT JOIN journal_entries je ON je.source_type = 'payroll_run' AND je.source_id = r.id
       WHERE je.id IS NULL AND r.status = 'paid'`
    )
    .all() as { id: string }[]
  for (const row of missingPayrollRuns) backfillOne('payroll_run', row.id, () => postPayrollRunEntry(db, row.id))
}
