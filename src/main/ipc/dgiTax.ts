import { ipcMain, dialog, BrowserWindow } from 'electron'
import { randomUUID } from 'crypto'
import { writeFileSync } from 'fs'
import { openCompanyDb } from '../db/company'
import type { DgiDeclaration, DgiMonthlySummary } from '../../shared/types'

/**
 * Monthly TCA summary, computed live from invoices/bills the same way
 * reports.ts computes P&L/balance sheet - shared by the read-only dashboard
 * view and by generateDeclaration below, so both always agree.
 *
 * Amounts are normalized to HTG via each row's own exchange_rate (already
 * true-to-the-transaction, same convention journal_lines uses for
 * debit_base/credit_base) so a company invoicing in USD still gets a
 * correct HTG total - TCA is filed in HTG regardless of invoice currency.
 */
function computeMonthlySummary(
  db: ReturnType<typeof openCompanyDb>,
  periodYear: number,
  periodMonth: number
): DgiMonthlySummary {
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

export function registerDgiTaxHandlers(): void {
  ipcMain.handle(
    'dgiTax:monthlySummary',
    (_e, companyId: string, periodYear: number, periodMonth: number): DgiMonthlySummary => {
      const db = openCompanyDb(companyId)
      return computeMonthlySummary(db, periodYear, periodMonth)
    }
  )

  ipcMain.handle('dgiTax:listDeclarations', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db
      .prepare('SELECT * FROM dgi_declarations ORDER BY period_year DESC, period_month DESC')
      .all() as DgiDeclaration[]
  })

  ipcMain.handle(
    'dgiTax:getDeclaration',
    (_e, companyId: string, periodYear: number, periodMonth: number) => {
      const db = openCompanyDb(companyId)
      return db
        .prepare('SELECT * FROM dgi_declarations WHERE period_year = ? AND period_month = ?')
        .get(periodYear, periodMonth) as DgiDeclaration | undefined
    }
  )

  // Snapshots computeMonthlySummary into a persisted dgi_declarations row.
  // Regenerating only ever touches a 'draft' row (or creates one) - once
  // finalized/submitted, a declaration's numbers are locked, since it's
  // meant to represent what was actually (about to be) filed, not whatever
  // the live ledger says today.
  ipcMain.handle(
    'dgiTax:generateDeclaration',
    (_e, companyId: string, periodYear: number, periodMonth: number) => {
      const db = openCompanyDb(companyId)
      const summary = computeMonthlySummary(db, periodYear, periodMonth)
      const existing = db
        .prepare('SELECT * FROM dgi_declarations WHERE period_year = ? AND period_month = ?')
        .get(periodYear, periodMonth) as DgiDeclaration | undefined

      if (existing && existing.status !== 'draft') {
        throw new Error(
          `Deklarasyon ${periodMonth}/${periodYear} deja ${existing.status} - li pa kapab regenere.`
        )
      }

      if (existing) {
        db.prepare(
          `UPDATE dgi_declarations SET total_sales_htg=@sales, tca_collected_htg=@collected,
           tca_deductible_htg=@deductible, tca_due_htg=@due, generated_at=datetime('now')
           WHERE id=@id`
        ).run({
          id: existing.id,
          sales: summary.totalSalesHtg,
          collected: summary.tcaCollectedHtg,
          deductible: summary.tcaDeductibleHtg,
          due: summary.tcaDueHtg
        })
        return db.prepare('SELECT * FROM dgi_declarations WHERE id = ?').get(existing.id) as DgiDeclaration
      }

      const id = randomUUID()
      db.prepare(
        `INSERT INTO dgi_declarations
         (id, period_year, period_month, status, total_sales_htg, tca_collected_htg, tca_deductible_htg, tca_due_htg, generated_at)
         VALUES (?, ?, ?, 'draft', ?, ?, ?, ?, datetime('now'))`
      ).run(id, periodYear, periodMonth, summary.totalSalesHtg, summary.tcaCollectedHtg, summary.tcaDeductibleHtg, summary.tcaDueHtg)
      return db.prepare('SELECT * FROM dgi_declarations WHERE id = ?').get(id) as DgiDeclaration
    }
  )

  ipcMain.handle('dgiTax:finalizeDeclaration', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    db.prepare("UPDATE dgi_declarations SET status = 'finalized' WHERE id = ? AND status = 'draft'").run(id)
    return db.prepare('SELECT * FROM dgi_declarations WHERE id = ?').get(id) as DgiDeclaration
  })

  ipcMain.handle('dgiTax:markSubmitted', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    db.prepare(
      "UPDATE dgi_declarations SET status = 'submitted', submitted_at = datetime('now') WHERE id = ? AND status = 'finalized'"
    ).run(id)
    return db.prepare('SELECT * FROM dgi_declarations WHERE id = ?').get(id) as DgiDeclaration
  })

  // A plain labeled CSV of the declaration's own numbers - NOT a rendering
  // of DGI's actual official form, which this app doesn't have a confirmed
  // layout for (same "verify before real use" caveat as the numbers
  // themselves). Gives the user something to work from when filing, rather
  // than nothing.
  ipcMain.handle('dgiTax:exportCsv', async (e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const declaration = db.prepare('SELECT * FROM dgi_declarations WHERE id = ?').get(id) as
      | DgiDeclaration
      | undefined
    if (!declaration) throw new Error('Declaration not found')

    const win = BrowserWindow.fromWebContents(e.sender)
    const defaultName = `TCA-${declaration.period_year}-${String(declaration.period_month).padStart(2, '0')}.csv`
    const result = await dialog.showSaveDialog(win ?? undefined!, {
      title: 'Ekspòte Deklarasyon TCA / Exporter la déclaration TCA',
      defaultPath: defaultName,
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    })
    if (result.canceled || !result.filePath) return undefined

    const rows = [
      ['periòd / période', `${declaration.period_month}/${declaration.period_year}`],
      ['statu / statut', declaration.status],
      ['total vant (HTG) / total ventes', declaration.total_sales_htg.toFixed(2)],
      ['TCA kolekte (HTG) / TCA collectée', declaration.tca_collected_htg.toFixed(2)],
      ['TCA dediktib (HTG) / TCA déductible', declaration.tca_deductible_htg.toFixed(2)],
      ['TCA pou peye (HTG) / TCA due', declaration.tca_due_htg.toFixed(2)],
      ['jenere / générée le', declaration.generated_at ?? ''],
      ['soumèt / soumise le', declaration.submitted_at ?? '']
    ]
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    writeFileSync(result.filePath, csv, 'utf-8')

    db.prepare('UPDATE dgi_declarations SET export_path = ? WHERE id = ?').run(result.filePath, id)
    return result.filePath
  })
}
