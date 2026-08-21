import { ipcMain } from 'electron'
import { openCompanyDb } from '../db/company'
import type { DgiMonthlySummary } from '../../shared/types'

/**
 * Read-only monthly TCA summary, computed live from invoices/bills the same
 * way reports.ts computes P&L/balance sheet - no write to dgi_declarations
 * here. Persisting an actual declaration (draft -> finalized -> submitted,
 * with the DGI-formatted export) is Phase 5's job; this is the dashboard
 * that shows where things stand before that.
 *
 * Amounts are normalized to HTG via each row's own exchange_rate (already
 * true-to-the-transaction, same convention journal_lines uses for
 * debit_base/credit_base) so a company invoicing in USD still gets a
 * correct HTG total - TCA is filed in HTG regardless of invoice currency.
 */
export function registerDgiTaxHandlers(): void {
  ipcMain.handle(
    'dgiTax:monthlySummary',
    (_e, companyId: string, periodYear: number, periodMonth: number): DgiMonthlySummary => {
      const db = openCompanyDb(companyId)

      const periodStart = `${periodYear}-${String(periodMonth).padStart(2, '0')}-01`
      const periodEnd = new Date(periodYear, periodMonth, 0).toISOString().slice(0, 10)

      const salesRow = db
        .prepare(
          `SELECT COALESCE(SUM(subtotal * exchange_rate), 0) as sales,
                  COALESCE(SUM(tax_amount * exchange_rate), 0) as tca
           FROM invoices
           WHERE status != 'draft' AND status != 'void'
             AND issue_date >= ? AND issue_date <= ?`
        )
        .get(periodStart, periodEnd) as { sales: number; tca: number }

      const deductibleRow = db
        .prepare(
          `SELECT COALESCE(SUM(tax_amount * exchange_rate), 0) as tca
           FROM bills
           WHERE status != 'draft' AND status != 'void'
             AND bill_date >= ? AND bill_date <= ?`
        )
        .get(periodStart, periodEnd) as { tca: number }

      const tcaCollectedHtg = Math.round(salesRow.tca * 100) / 100
      const tcaDeductibleHtg = Math.round(deductibleRow.tca * 100) / 100

      return {
        periodYear,
        periodMonth,
        periodStart,
        periodEnd,
        totalSalesHtg: Math.round(salesRow.sales * 100) / 100,
        tcaCollectedHtg,
        tcaDeductibleHtg,
        tcaDueHtg: Math.round((tcaCollectedHtg - tcaDeductibleHtg) * 100) / 100
      }
    }
  )
}
