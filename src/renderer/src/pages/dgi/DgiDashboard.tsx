import React, { useEffect, useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { formatMoney } from '../../lib/format'
import type { DgiMonthlySummary } from '../../../../shared/types'

const MONTH_NAMES_HT = [
  'Janvye', 'Fevriye', 'Mas', 'Avril', 'Me', 'Jen',
  'Jiyè', 'Out', 'Septanm', 'Oktòb', 'Novanm', 'Desanm'
]

/**
 * Read-only monthly TCA dashboard. Computes live from invoices/bills via
 * dgiTax:monthlySummary (see src/main/ipc/dgiTax.ts) - does not create or
 * touch a dgi_declarations row. "Generate declaration" (draft -> finalized
 * -> submitted, DGI-formatted CSV/PDF export) is Phase 5.
 */
export default function DgiDashboard(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const now = useMemo(() => new Date(), [])
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [summary, setSummary] = useState<DgiMonthlySummary | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!activeCompany) return
    setLoading(true)
    window.api.dgiTax
      .monthlySummary(activeCompany.id, year, month)
      .then((s) => setSummary(s as DgiMonthlySummary))
      .finally(() => setLoading(false))
  }, [activeCompany, year, month])

  const years = useMemo(() => {
    const y = now.getFullYear()
    return [y - 1, y, y + 1]
  }, [now])

  return (
    <div className="max-w-4xl">
      <h1 className="text-lg font-bold text-ink-900 mb-3">{t('dgiDeclaration')}</h1>

      <div className="qb-panel mb-4">
        <div className="qb-panel-header">
          <span>{t('period')}</span>
        </div>
        <div className="p-4 flex items-end gap-3">
          <div>
            <label className="label">{t('period')}</label>
            <div className="flex gap-2">
              <select
                className="qb-input"
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
              >
                {MONTH_NAMES_HT.map((name, idx) => (
                  <option key={idx} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                className="qb-input"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {summary && (
            <div className="text-xs text-ink-500 pb-1.5">
              {summary.periodStart} → {summary.periodEnd}
            </div>
          )}
        </div>
      </div>

      <div className="border border-amber-300 bg-amber-50 text-amber-900 text-xs px-3 py-2 mb-4">
        ⚠ {t('placeholderFiguresWarning')}
      </div>

      <div className="qb-panel">
        <div className="qb-panel-header">
          <span>TCA — {MONTH_NAMES_HT[month - 1]} {year}</span>
        </div>
        {loading || !summary ? (
          <div className="p-6 text-center text-ink-400 text-sm">{t('noData')}</div>
        ) : (
          <table className="qb-table">
            <tbody>
              <tr>
                <td className="font-medium">{t('totalSales')}</td>
                <td className="qb-amount">{formatMoney(summary.totalSalesHtg, 'HTG')}</td>
              </tr>
              <tr>
                <td className="font-medium">{t('tcaCollected')}</td>
                <td className="qb-amount">{formatMoney(summary.tcaCollectedHtg, 'HTG')}</td>
              </tr>
              <tr>
                <td className="font-medium">{t('tcaDeductible')}</td>
                <td className="qb-amount">{formatMoney(summary.tcaDeductibleHtg, 'HTG')}</td>
              </tr>
              <tr aria-selected="true">
                <td className="font-bold">{t('tcaDue')}</td>
                <td
                  className={`qb-amount font-bold ${summary.tcaDueHtg > 0 ? 'negative' : ''}`}
                >
                  {formatMoney(summary.tcaDueHtg, 'HTG')}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      <div className="flex justify-end mt-3">
        <button type="button" className="qb-btn-primary" disabled title={t('placeholderFiguresWarning')}>
          {t('generate')} {t('dgiDeclaration')}
        </button>
      </div>
    </div>
  )
}
