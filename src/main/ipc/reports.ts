import { ipcMain } from 'electron'
import { openCompanyDb } from '../db/company'
import { refreshOverdueStatuses } from './invoices'
import type { Account, ARAgingRow, BalanceSheet, Contact, DashboardSummary, Invoice, ProfitAndLoss } from '../../shared/types'

function daysBetween(a: Date, b: Date): number {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24))
}

export function registerReportHandlers(): void {
  ipcMain.handle(
    'reports:profitAndLoss',
    (_e, companyId: string, periodStart: string, periodEnd: string) => {
      const db = openCompanyDb(companyId)
      const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]
      const accountMap = new Map(accounts.map((a) => [a.id, a]))

      const incomeRows = db
        .prepare(
          `SELECT ii.account_id as account_id, SUM(ii.amount) as total
           FROM invoice_items ii
           JOIN invoices i ON i.id = ii.invoice_id
           WHERE i.status != 'draft' AND i.status != 'void'
             AND i.issue_date >= ? AND i.issue_date <= ?
           GROUP BY ii.account_id`
        )
        .all(periodStart, periodEnd) as { account_id: string | null; total: number }[]

      const expenseRows = db
        .prepare(
          `SELECT account_id, SUM(amount) as total FROM expenses
           WHERE date >= ? AND date <= ?
           GROUP BY account_id`
        )
        .all(periodStart, periodEnd) as { account_id: string | null; total: number }[]

      const fallbackIncomeAccount = accounts.find((a) => a.subtype === 'sales')
      const fallbackExpenseAccount = accounts.find((a) => a.subtype === 'other_expense')

      const income = incomeRows
        .filter((r) => r.total)
        .map((r) => ({
          account: (r.account_id ? accountMap.get(r.account_id) : undefined) ?? fallbackIncomeAccount!,
          total: r.total
        }))
        .filter((r) => r.account)

      const expense = expenseRows
        .filter((r) => r.total)
        .map((r) => ({
          account: (r.account_id ? accountMap.get(r.account_id) : undefined) ?? fallbackExpenseAccount!,
          total: r.total
        }))
        .filter((r) => r.account)

      const totalIncome = income.reduce((s, r) => s + r.total, 0)
      const totalExpense = expense.reduce((s, r) => s + r.total, 0)

      const result: ProfitAndLoss = {
        income,
        expense,
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpense: Math.round(totalExpense * 100) / 100,
        netIncome: Math.round((totalIncome - totalExpense) * 100) / 100,
        periodStart,
        periodEnd
      }
      return result
    }
  )

  ipcMain.handle('reports:balanceSheet', (_e, companyId: string, asOf: string) => {
    const db = openCompanyDb(companyId)
    const accounts = db.prepare('SELECT * FROM accounts').all() as Account[]

    const receivableRow = db
      .prepare(
        `SELECT COALESCE(SUM(total - amount_paid), 0) as total FROM invoices
         WHERE status != 'draft' AND status != 'void' AND issue_date <= ?`
      )
      .get(asOf) as { total: number }

    const cashInRow = db
      .prepare('SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE date <= ?')
      .get(asOf) as { total: number }

    const cashOutRow = db
      .prepare(
        "SELECT COALESCE(SUM(amount + tax_amount), 0) as total FROM expenses WHERE status = 'paid' AND date <= ?"
      )
      .get(asOf) as { total: number }

    const payableRow = db
      .prepare(
        "SELECT COALESCE(SUM(amount + tax_amount), 0) as total FROM expenses WHERE status = 'unpaid' AND date <= ?"
      )
      .get(asOf) as { total: number }

    const cash = Math.round((cashInRow.total - cashOutRow.total) * 100) / 100
    const receivable = Math.round(receivableRow.total * 100) / 100
    const payable = Math.round(payableRow.total * 100) / 100

    const cashAccount = accounts.find((a) => a.subtype === 'cash')
    const arAccount = accounts.find((a) => a.subtype === 'accounts_receivable')
    const apAccount = accounts.find((a) => a.subtype === 'accounts_payable')
    const equityAccount = accounts.find((a) => a.subtype === 'retained_earnings')

    const assets = [
      cashAccount ? { account: cashAccount, total: cash } : null,
      arAccount ? { account: arAccount, total: receivable } : null
    ].filter(Boolean) as { account: Account; total: number }[]

    const liabilities = [apAccount ? { account: apAccount, total: payable } : null].filter(
      Boolean
    ) as { account: Account; total: number }[]

    const totalAssets = assets.reduce((s, r) => s + r.total, 0)
    const totalLiabilities = liabilities.reduce((s, r) => s + r.total, 0)
    const netEquity = Math.round((totalAssets - totalLiabilities) * 100) / 100

    const equity = equityAccount ? [{ account: equityAccount, total: netEquity }] : []

    const result: BalanceSheet = {
      assets,
      liabilities,
      equity,
      totalAssets: Math.round(totalAssets * 100) / 100,
      totalLiabilities: Math.round(totalLiabilities * 100) / 100,
      totalEquity: netEquity,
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

    const receivableRow = db
      .prepare(
        "SELECT COALESCE(SUM(total - amount_paid), 0) as total FROM invoices WHERE status IN ('sent','partial','overdue')"
      )
      .get() as { total: number }

    const overdueRow = db
      .prepare(
        "SELECT COALESCE(SUM(total - amount_paid), 0) as total FROM invoices WHERE status = 'overdue'"
      )
      .get() as { total: number }

    const revenueRow = db
      .prepare(
        "SELECT COALESCE(SUM(subtotal), 0) as total FROM invoices WHERE status != 'draft' AND status != 'void' AND issue_date >= ? AND issue_date <= ?"
      )
      .get(monthStart, monthEnd) as { total: number }

    const expenseRow = db
      .prepare('SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date >= ? AND date <= ?')
      .get(monthStart, monthEnd) as { total: number }

    const cashInRow = db
      .prepare('SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE date <= ?')
      .get(today) as { total: number }
    const cashOutRow = db
      .prepare("SELECT COALESCE(SUM(amount + tax_amount), 0) as total FROM expenses WHERE status = 'paid' AND date <= ?")
      .get(today) as { total: number }

    const recentInvoices = db
      .prepare('SELECT * FROM invoices ORDER BY created_at DESC LIMIT 5')
      .all() as Invoice[]

    const result: DashboardSummary = {
      totalReceivable: Math.round(receivableRow.total * 100) / 100,
      totalOverdue: Math.round(overdueRow.total * 100) / 100,
      revenueThisMonth: Math.round(revenueRow.total * 100) / 100,
      expensesThisMonth: Math.round(expenseRow.total * 100) / 100,
      cashPosition: Math.round((cashInRow.total - cashOutRow.total) * 100) / 100,
      recentInvoices
    }
    return result
  })
}
