import { ipcMain } from 'electron'
import { openCompanyDb } from '../db/company'
import { refreshOverdueStatuses } from './invoices'
import { round2 } from '../ledger/postingService'
import { getAccountBalances, getAccountMovements } from '../ledger/queries'
import type { Account, ARAgingRow, BalanceSheet, Contact, DashboardSummary, Invoice, ProfitAndLoss } from '../../shared/types'

function daysBetween(a: Date, b: Date): number {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24))
}

export function registerReportHandlers(): void {
  ipcMain.handle(
    'reports:profitAndLoss',
    (_e, companyId: string, periodStart: string, periodEnd: string) => {
      // Phase 6: reads straight off the ledger (getAccountMovements) instead
      // of separately querying invoice_items/expenses/bill_items - every
      // income/expense-posting document (invoices, bills, expenses, and
      // whatever posts to the ledger in the future) shows up here for free,
      // with no per-document-type query to keep in sync.
      const db = openCompanyDb(companyId)
      const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
      const movements = getAccountMovements(db, periodStart, periodEnd)

      const income = accounts
        .filter((a) => a.type === 'income' && movements.get(a.id))
        .map((a) => ({ account: a, total: movements.get(a.id)! }))

      const expense = accounts
        .filter((a) => a.type === 'expense' && movements.get(a.id))
        .map((a) => ({ account: a, total: movements.get(a.id)! }))

      const totalIncome = round2(income.reduce((s, r) => s + r.total, 0))
      const totalExpense = round2(expense.reduce((s, r) => s + r.total, 0))

      const result: ProfitAndLoss = {
        income,
        expense,
        totalIncome,
        totalExpense,
        netIncome: round2(totalIncome - totalExpense),
        periodStart,
        periodEnd
      }
      return result
    }
  )

  ipcMain.handle('reports:balanceSheet', (_e, companyId: string, asOf: string) => {
    // Phase 6: a true balance sheet built from every account's actual ledger
    // balance as of `asOf`, not just the three hardcoded cash/AR/AP lines
    // the old hand-rolled version had - inventory, fixed assets, ONA/OFATMA/
    // IRI payables, MonCash/Natcash clearing, all show up automatically the
    // moment something posts to them.
    const db = openCompanyDb(companyId)
    const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
    const balances = getAccountBalances(db, asOf)
    const nonZero = (a: Account): boolean => Math.abs(balances.get(a.id) ?? 0) > 0.005

    const assets = accounts
      .filter((a) => a.type === 'asset' && nonZero(a))
      .map((a) => ({ account: a, total: balances.get(a.id)! }))
    const liabilities = accounts
      .filter((a) => a.type === 'liability' && nonZero(a))
      .map((a) => ({ account: a, total: balances.get(a.id)! }))
    const equity = accounts
      .filter((a) => a.type === 'equity' && nonZero(a))
      .map((a) => ({ account: a, total: balances.get(a.id)! }))

    // Nothing closes income/expense into retained_earnings at period-end
    // (no such step exists yet), so current-to-date net income still sits
    // in income/expense accounts. Folded into equity as "current earnings"
    // on the retained_earnings line, same way QuickBooks shows it before a
    // formal year-end close - this is what makes assets = liabilities +
    // equity hold exactly, given the ledger's own balanced-entry invariant.
    let netIncomeToDate = 0
    for (const a of accounts) {
      const bal = balances.get(a.id) ?? 0
      if (a.type === 'income') netIncomeToDate = round2(netIncomeToDate + bal)
      if (a.type === 'expense') netIncomeToDate = round2(netIncomeToDate - bal)
    }
    const retainedEarningsAccount = accounts.find((a) => a.subtype === 'retained_earnings')
    if (retainedEarningsAccount) {
      const idx = equity.findIndex((r) => r.account.id === retainedEarningsAccount.id)
      const existing = idx >= 0 ? equity[idx].total : 0
      const combined = round2(existing + netIncomeToDate)
      if (Math.abs(combined) > 0.005) {
        const row = { account: retainedEarningsAccount, total: combined }
        if (idx >= 0) equity[idx] = row
        else equity.push(row)
      } else if (idx >= 0) {
        equity.splice(idx, 1)
      }
    }

    const totalAssets = round2(assets.reduce((s, r) => s + r.total, 0))
    const totalLiabilities = round2(liabilities.reduce((s, r) => s + r.total, 0))
    const totalEquity = round2(equity.reduce((s, r) => s + r.total, 0))

    const result: BalanceSheet = {
      assets,
      liabilities,
      equity,
      totalAssets,
      totalLiabilities,
      totalEquity,
      asOf
    }
    return result
  })

  ipcMain.handle('reports:arAging', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    refreshOverdueStatuses(db)
    const invoices = db
      .prepare("SELECT * FROM invoices WHERE status IN ('sent','partial','overdue')")
      .all() as Invoice[]
    const contacts = db.prepare('SELECT * FROM contacts').all() as Contact[]
    const contactMap = new Map(contacts.map((c) => [c.id, c]))

    const rowsByContact = new Map<string, ARAgingRow>()
    const now = new Date()

    for (const inv of invoices) {
      const balance = Math.round((inv.total - inv.amount_paid) * 100) / 100
      if (balance <= 0) continue
      const contact = contactMap.get(inv.contact_id)
      if (!contact) continue
      const dueDate = inv.due_date ? new Date(inv.due_date) : new Date(inv.issue_date)
      const overdueDays = daysBetween(now, dueDate)

      if (!rowsByContact.has(contact.id)) {
        rowsByContact.set(contact.id, {
          contact,
          current: 0,
          days30: 0,
          days60: 0,
          days90plus: 0,
          total: 0
        })
      }
      const row = rowsByContact.get(contact.id)!
      if (overdueDays <= 0) row.current += balance
      else if (overdueDays <= 30) row.days30 += balance
      else if (overdueDays <= 60) row.days60 += balance
      else row.days90plus += balance
      row.total += balance
    }

    return Array.from(rowsByContact.values()).sort((a, b) => b.total - a.total)
  })

  ipcMain.handle('reports:dashboard', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    refreshOverdueStatuses(db)
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10)
    const today = now.toISOString().slice(0, 10)

    // Phase 6: receivable/revenue/expenses/cash all read off the ledger now
    // (AR account balance, income/expense movement, cash-type account
    // balances) instead of four separate ad-hoc queries that had to be kept
    // in sync with every new document type by hand. totalOverdue stays a
    // direct invoices query - "overdue" is a per-invoice due-date fact, not
    // something a single account balance can express.
    const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
    const balancesToday = getAccountBalances(db, today)
    const movementsThisMonth = getAccountMovements(db, monthStart, monthEnd)

    const arAccount = accounts.find((a) => a.subtype === 'accounts_receivable')
    const totalReceivable = round2(arAccount ? balancesToday.get(arAccount.id) ?? 0 : 0)

    const overdueRow = db
      .prepare(
        "SELECT COALESCE(SUM(total - amount_paid), 0) as total FROM invoices WHERE status = 'overdue'"
      )
      .get() as { total: number }

    let revenueThisMonth = 0
    let expensesThisMonth = 0
    for (const a of accounts) {
      const mv = movementsThisMonth.get(a.id) ?? 0
      if (a.type === 'income') revenueThisMonth = round2(revenueThisMonth + mv)
      if (a.type === 'expense') expensesThisMonth = round2(expensesThisMonth + mv)
    }

    const cashSubtypes = new Set(['cash', 'bank_htg', 'bank_usd', 'moncash_clearing', 'natcash_clearing'])
    let cashPosition = 0
    for (const a of accounts) {
      if (a.subtype && cashSubtypes.has(a.subtype)) {
        cashPosition = round2(cashPosition + (balancesToday.get(a.id) ?? 0))
      }
    }

    const recentInvoices = db
      .prepare('SELECT * FROM invoices ORDER BY created_at DESC LIMIT 5')
      .all() as Invoice[]

    const result: DashboardSummary = {
      totalReceivable,
      totalOverdue: round2(overdueRow.total),
      revenueThisMonth,
      expensesThisMonth,
      cashPosition,
      recentInvoices
    }
    return result
  })

  // The ledger's first read-only UI surface (Phase 6) - a Journal listing
  // and a Trial Balance, so postingService.ts's work is actually visible
  // somewhere instead of only ever being written to.
  ipcMain.handle('reports:journal', (_e, companyId: string, periodStart: string, periodEnd: string) => {
    const db = openCompanyDb(companyId)
    const entries = db
      .prepare(
        `SELECT * FROM journal_entries WHERE entry_date >= ? AND entry_date <= ?
         ORDER BY entry_date, posted_at`
      )
      .all(periodStart, periodEnd) as {
      id: string
      entry_date: string
      memo: string | null
      source_type: string
      source_id: string | null
      posted_at: string
    }[]

    const lineStmt = db.prepare(
      `SELECT jl.*, a.name as account_name, a.code as account_code, c.name as contact_name
       FROM journal_lines jl
       JOIN accounts a ON a.id = jl.account_id
       LEFT JOIN contacts c ON c.id = jl.contact_id
       WHERE jl.entry_id = ?
       ORDER BY jl.line_order`
    )

    return entries.map((e) => ({ ...e, lines: lineStmt.all(e.id) }))
  })

  ipcMain.handle('reports:trialBalance', (_e, companyId: string, asOf: string) => {
    const db = openCompanyDb(companyId)
    const accounts = db.prepare('SELECT * FROM accounts ORDER BY code').all() as Account[]
    const balances = getAccountBalances(db, asOf)
    const debitNormal = new Set(['asset', 'expense'])

    const rows = accounts
      .filter((a) => Math.abs(balances.get(a.id) ?? 0) > 0.005)
      .map((a) => {
        const bal = balances.get(a.id) ?? 0
        const isDebitNormal = debitNormal.has(a.type)
        // A balance on the "wrong" side (e.g. an overdrawn bank account, or
        // a liability paid down past zero) still needs to land somewhere -
        // flip columns rather than showing a negative number in a trial
        // balance, which isn't how one is ever displayed.
        return {
          account: a,
          debit: isDebitNormal ? Math.max(bal, 0) : Math.max(-bal, 0),
          credit: isDebitNormal ? Math.max(-bal, 0) : Math.max(bal, 0)
        }
      })

    const totalDebit = round2(rows.reduce((s, r) => s + r.debit, 0))
    const totalCredit = round2(rows.reduce((s, r) => s + r.credit, 0))
    return { rows, totalDebit, totalCredit, asOf }
  })

  // Banking register: every journal line ever posted to one account, in
  // date order, with a running balance - the classic checkbook-register
  // view, built directly on the same ledger the Journal tab reads.
  ipcMain.handle('reports:accountRegister', (_e, companyId: string, accountId: string) => {
    const db = openCompanyDb(companyId)
    const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(accountId) as Account | undefined
    if (!account) return undefined

    const lines = db
      .prepare(
        `SELECT jl.*, je.entry_date as entry_date, je.memo as entry_memo, je.source_type as source_type,
                c.name as contact_name
         FROM journal_lines jl
         JOIN journal_entries je ON je.id = jl.entry_id
         LEFT JOIN contacts c ON c.id = jl.contact_id
         WHERE jl.account_id = ?
         ORDER BY je.entry_date, je.posted_at, jl.line_order`
      )
      .all(accountId) as {
      entry_date: string
      entry_memo: string | null
      source_type: string
      contact_name: string | null
      debit_base: number
      credit_base: number
      currency: string
      debit: number
      credit: number
    }[]

    const debitNormal = account.type === 'asset' || account.type === 'expense'
    let running = 0
    const rows = lines.map((l) => {
      running = round2(running + (debitNormal ? l.debit_base - l.credit_base : l.credit_base - l.debit_base))
      return { ...l, runningBalance: running }
    })

    return { account, rows, balance: running }
  })
}
