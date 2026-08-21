import React, { useEffect, useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import { formatMoney } from '../../lib/format'
import type { DgiDeclaration, DgiMonthlySummary } from '../../../../shared/types'

const MONTH_NAMES_HT = [
  'Janvye', 'Fevriye', 'Mas', 'Avril', 'Me', 'Jen',
  'Jiyè', 'Out', 'Septanm', 'Oktòb', 'Novanm', 'Desanm'
]

/**
 * Monthly TCA dashboard + declaration workflow. The live summary
 * (dgiTax:monthlySummary) and a persisted declaration snapshot
 * (dgi_declarations, via dgiTax:generateDeclaration/finalizeDeclaration/
 * markSubmitted) are deliberately separate: the summary always reflects
 * today's ledger, the declaration is a point-in-time record of what was
 * (about to be) filed, locked once it moves past 'draft'.
 *
 * The CSV export (exportCsv) is a plain labeled summary, not a rendering of
 * DGI's actual official form - this app doesn't have a confirmed layout for
 * that. Same for the underlying numbers: withholding_entries (acompte
 * provisionnel / retenue à la source) stays untouched here on purpose -
 * auto-generating those would mean guessing at thresholds/rates this
 * session has no confirmed source for, which is exactly the kind of
 * placeholder-with-real-consequences this app is already careful to flag
 * rather than silently invent.
 */
export default function DgiDashboard(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const now = useMemo(() => new Date(), [])
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [summary, setSummary] = useState<DgiMonthlySummary | null>(null)
  const [declaration, setDeclaration] = useState<DgiDeclaration | undefined>(undefined)
  const [loading, setLoading] = useState(false)

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    setLoading(true)
    try {
      const [s, d] = await Promise.all([
        window.api.dgiTax.monthlySummary(activeCompany.id, year, month),
        window.api.dgiTax.getDeclaration(activeCompany.id, year, month)
      ])
      setSummary(s as DgiMonthlySummary)
      setDeclaration(d as DgiDeclaration | undefined)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany, year, month])

  const years = useMemo(() => {
    const y = now.getFullYear()
    return [y - 1, y, y + 1]
  }, [now])

  const handleGenerate = async (): Promise<void> => {
    if (!activeCompany) return
    const d = await window.api.dgiTax.generateDeclaration(activeCompany.id, year, month)
    setDeclaration(d as DgiDeclaration)
  }

  const handleFinalize = async (): Promise<void> => {
    if (!activeCompany || !declaration) return
    const d = await window.api.dgiTax.finalizeDeclaration(activeCompany.id, declaration.id)
    setDeclaration(d as DgiDeclaration)
  }

  const handleSubmit = async (): Promise<void> => {
    if (!activeCompany || !declaration) return
    const d = await window.api.dgiTax.markSubmitted(activeCompany.id, declaration.id)
    setDeclaration(d as DgiDeclaration)
  }

  const handleExport = async (): Promise<void> => {
    if (!activeCompany || !declaration) return
    await window.api.dgiTax.exportCsv(activeCompany.id, declaration.id)
  }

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
          {declaration && (
            <div className="text-xs pb-1.5 ml-auto">
              <span
                className={`px-2 py-0.5 font-medium ${
                  declaration.status === 'submitted'
                    ? 'bg-brand-100 text-brand-700'
                    : declaration.status === 'finalized'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-ink-100 text-ink-600'
                }`}
              >
                {t(declaration.status)}
              </span>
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

      {declaration && declaration.status !== 'draft' && (
        <div className="text-xs text-ink-500 mt-2">
          {declaration.status === 'submitted' ? t('submitted') : t('finalized')}
          {declaration.generated_at ? ` · ${declaration.generated_at}` : ''}
        </div>
      )}

      <div className="flex justify-end gap-2 mt-3">
        {(!declaration || declaration.status === 'draft') && (
          <button type="button" onClick={handleGenerate} className="qb-btn-secondary">
            {t('generate')} {t('dgiDeclaration')}
          </button>
        )}
        {declaration && declaration.status === 'draft' && (
          <button type="button" onClick={handleFinalize} className="qb-btn-secondary">
            {t('finalize')}
          </button>
        )}
        {declaration && declaration.status === 'finalized' && (
          <button type="button" onClick={handleSubmit} className="qb-btn-secondary">
            {t('submit')}
          </button>
        )}
        {declaration && (
          <button type="button" onClick={handleExport} className="qb-btn-primary">
            {t('exportCsv')}
          </button>
        )}
      </div>
    </div>
  )
}
