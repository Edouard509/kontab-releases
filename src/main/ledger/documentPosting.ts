// The document -> journal-entry mappings, shared between the ipc handlers
// (posting on create/update/setStatus/delete) and backfill.ts (posting
// retroactively for a company database that predates Phase 5/6/7). Living
// here rather than inside ipc/invoices.ts etc. is what lets backfill.ts
// reuse the exact same logic without db/company.ts (which backfill.ts is
// called from) ever importing an ipc/*.ts file.
import type { openCompanyDb } from '../db/company'
import { cashRoleFor, postEntry, resolveAccountId, round2, voidEntriesFor, type PostingLine } from './postingService'
import type {
  Account,
  Bill,
  BillItem,
  BillPayment,
  Expense,
  Invoice,
  InvoiceItem,
  Payment,
  PayrollLine,
  PayrollRun,
  SystemAccountRole
} from '../../shared/types'

// Dr Accounts Receivable (total) / Cr Income accounts (per line, subtotal
// portion) / Cr TCA Collected (tax portion). A draft or void invoice posts
// nothing (and un-posts whatever was there before, e.g. an edit that moved
// a sent invoice back to draft). Line items without an explicit income
// account fall back to accounts.subtype 'sales'.
export function postInvoiceEntry(db: ReturnType<typeof openCompanyDb>, invoiceId: string): void {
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

// Dr Cash/Bank (by method + currency, see cashRoleFor) / Cr Accounts
// Receivable. Invoice-level posting doesn't depend on amount_paid, so a
// payment only ever needs to post or void its own entry.
export function postPaymentEntry(db: ReturnType<typeof openCompanyDb>, paymentId: string): void {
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

// Dr Expense accounts (per line, subtotal portion) + Dr TCA Collected (tax
// portion, as a contra-reduction) / Cr Accounts Payable (total). Kontab
// doesn't carry a separate "input VAT recoverable" asset account - TCA paid
// on a purchase nets against the same tca_collected liability account TCA
// on sales credits into, matching DgiDashboard's own tcaDue = tcaCollected
// - tcaDeductible netting.
export function postBillEntry(db: ReturnType<typeof openCompanyDb>, billId: string): void {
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

// Dr Accounts Payable / Cr Cash/Bank (by method + currency) - the AP mirror
// of postPaymentEntry.
export function postBillPaymentEntry(db: ReturnType<typeof openCompanyDb>, paymentId: string): void {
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

// Dr Expense account (+ Dr TCA Collected as a contra) / Cr Accounts Payable
// when unpaid, or Cr Cash-or-Bank when paid - a single-line mirror of
// postBillEntry, since an expense row carries one account rather than a
// line-item grid.
export function postExpenseEntry(db: ReturnType<typeof openCompanyDb>, expenseId: string): void {
  const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId) as Expense | undefined
  if (!expense) {
    voidEntriesFor(db, 'expense', expenseId)
    return
  }

  const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
  const fallbackExpense = accounts.find((a) => a.subtype === 'other_expense')
  const expenseAccount =
    (expense.account_id ? accounts.find((a) => a.id === expense.account_id) : undefined) ?? fallbackExpense
  if (!expenseAccount) return // no expense account configured at all - nothing sane to post

  const creditRole = expense.status === 'paid' ? cashRoleFor(expense.payment_method, expense.currency) : 'accounts_payable'
  const lines: PostingLine[] = [
    {
      accountId: expenseAccount.id,
      currency: expense.currency,
      exchangeRate: expense.exchange_rate,
      debit: expense.amount,
      credit: 0
    }
  ]
  if (expense.tax_amount) {
    lines.push({
      accountId: resolveAccountId(db, 'tca_collected'),
      currency: expense.currency,
      exchangeRate: expense.exchange_rate,
      debit: expense.tax_amount,
      credit: 0
    })
  }
  lines.push({
    accountId: resolveAccountId(db, creditRole),
    contactId: expense.vendor_id,
    currency: expense.currency,
    exchangeRate: expense.exchange_rate,
    debit: 0,
    credit: round2(expense.amount + expense.tax_amount)
  })

  postEntry(db, {
    entryDate: expense.date,
    memo: 'Depans',
    sourceType: 'expense',
    sourceId: expenseId,
    lines
  })
}

// Dr Payroll Expense (gross, accounts.subtype 'payroll') + Dr ONA Employer
// Expense + Dr OFATMA Employer Expense / Cr ONA Payable (employee AND
// employer portions together - both get remitted to ONA in the same
// payment, so one payable account is correct even though its role name
// says "employee") + Cr OFATMA Payable + Cr IRI Withholding Payable + Cr
// Cash/Bank (net pay). Only posts once a run is marked 'paid' - 'draft'/
// 'finalized' are calculation states before any cash has actually moved,
// and this schema has no "wages payable" liability account to accrue into
// in between, so there's nothing sane to post until payment happens.
export function postPayrollRunEntry(
  db: ReturnType<typeof openCompanyDb>,
  runId: string,
  cashRole: SystemAccountRole = 'bank_htg'
): void {
  const run = db.prepare('SELECT * FROM payroll_runs WHERE id = ?').get(runId) as PayrollRun | undefined
  if (!run) return
  if (run.status !== 'paid') {
    voidEntriesFor(db, 'payroll_run', runId)
    return
  }

  const lines = db.prepare('SELECT * FROM payroll_lines WHERE run_id = ?').all(runId) as PayrollLine[]
  if (lines.length === 0) return

  const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
  const payrollExpenseAccount = accounts.find((a) => a.subtype === 'payroll')
  if (!payrollExpenseAccount) return // no payroll expense account configured - nothing sane to post

  let gross = 0
  let onaEmployee = 0
  let onaEmployer = 0
  let ofatmaEmployer = 0
  let iriWithheld = 0
  let netPay = 0
  let otherDeductions = 0
  for (const l of lines) {
    gross = round2(gross + l.gross_salary_htg)
    onaEmployee = round2(onaEmployee + l.ona_employee_htg)
    onaEmployer = round2(onaEmployer + l.ona_employer_htg)
    ofatmaEmployer = round2(ofatmaEmployer + l.ofatma_employer_htg)
    iriWithheld = round2(iriWithheld + l.iri_withheld_htg)
    netPay = round2(netPay + l.net_pay_htg)
    otherDeductions = round2(otherDeductions + l.other_deductions_htg)
  }

  const postingLines: PostingLine[] = [
    { accountId: payrollExpenseAccount.id, currency: 'HTG', exchangeRate: 1, debit: gross, credit: 0 }
  ]
  if (onaEmployer) {
    postingLines.push({
      accountId: resolveAccountId(db, 'ona_employer_expense'),
      currency: 'HTG',
      exchangeRate: 1,
      debit: onaEmployer,
      credit: 0
    })
  }
  if (ofatmaEmployer) {
    postingLines.push({
      accountId: resolveAccountId(db, 'ofatma_employer_expense'),
      currency: 'HTG',
      exchangeRate: 1,
      debit: ofatmaEmployer,
      credit: 0
    })
  }

  const onaPayableTotal = round2(onaEmployee + onaEmployer)
  if (onaPayableTotal) {
    postingLines.push({
      accountId: resolveAccountId(db, 'ona_employee_payable'),
      currency: 'HTG',
      exchangeRate: 1,
      debit: 0,
      credit: onaPayableTotal
    })
  }
  if (ofatmaEmployer) {
    postingLines.push({
      accountId: resolveAccountId(db, 'ofatma_payable'),
      currency: 'HTG',
      exchangeRate: 1,
      debit: 0,
      credit: ofatmaEmployer
    })
  }
  if (iriWithheld) {
    postingLines.push({
      accountId: resolveAccountId(db, 'iri_withholding_payable'),
      currency: 'HTG',
      exchangeRate: 1,
      debit: 0,
      credit: iriWithheld
    })
  }
  postingLines.push({
    accountId: resolveAccountId(db, cashRole),
    currency: 'HTG',
    exchangeRate: 1,
    debit: 0,
    credit: netPay
  })
  // other_deductions_htg (rare, always 0 from the current payroll run
  // calculator - see payroll.ts) reduces net pay without this schema having
  // a dedicated liability account for it. Credited back to the payroll
  // expense account itself as a contra so the entry still balances instead
  // of silently going out of balance the day something starts setting it.
  if (otherDeductions) {
    postingLines.push({
      accountId: payrollExpenseAccount.id,
      currency: 'HTG',
      exchangeRate: 1,
      debit: 0,
      credit: otherDeductions
    })
  }

  postEntry(db, {
    entryDate: run.pay_date,
    memo: `Peman Salè ${run.pay_date}`,
    sourceType: 'payroll_run',
    sourceId: runId,
    lines: postingLines
  })
}
