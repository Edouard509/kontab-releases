import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { formatMoney } from '../../lib/format'
import StatusBadge from '../../components/StatusBadge'
import type { PayrollLine, PayrollRunWithLines } from '../../../../shared/types'

export default function PayrollRunView(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const [run, setRun] = useState<PayrollRunWithLines | null>(null)

  const load = async (): Promise<void> => {
    if (!activeCompany || !id) return
    const r = (await window.api.payroll.get(activeCompany.id, id)) as PayrollRunWithLines
    setRun(r)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany, id])

  if (!run) return <div className="text-ink-400">…</div>

  const totals = run.lines.reduce(
    (acc, l) => ({
      gross: acc.gross + l.gross_salary_htg,
      ona_employee: acc.ona_employee + l.ona_employee_htg,
      ona_employer: acc.ona_employer + l.ona_employer_htg,
      ofatma: acc.ofatma + l.ofatma_employer_htg,
      iri: acc.iri + l.iri_withheld_htg,
      net: acc.net + l.net_pay_htg
    }),
    { gross: 0, ona_employee: 0, ona_employer: 0, ofatma: 0, iri: 0, net: 0 }
  )

  const handleFinalize = async (): Promise<void> => {
    if (!activeCompany || !id) return
    await window.api.payroll.finalize(activeCompany.id, id)
    load()
  }

  const handleMarkPaid = async (): Promise<void> => {
    if (!activeCompany || !id) return
    if (!confirm(`${t('markPaid')}?`)) return
    await window.api.payroll.markPaid(activeCompany.id, id)
    load()
  }

  const handleDelete = async (): Promise<void> => {
    if (!activeCompany || !id) return
    if (!confirm(t('confirmDelete'))) return
    await window.api.payroll.delete(activeCompany.id, id)
    navigate('/payroll/runs')
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-bold text-ink-900">{run.pay_date}</h1>
          <div className="text-sm text-ink-500">
            {run.period_start} → {run.period_end}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={run.status} />
          {run.status === 'draft' && (
            <button onClick={handleFinalize} className="qb-btn-secondary">
              {t('finalize')}
            </button>
          )}
          {run.status === 'finalized' && (
            <button onClick={handleMarkPaid} className="qb-btn-primary">
              {t('markPaid')}
            </button>
          )}
          <button onClick={handleDelete} className="qb-btn-secondary text-red-500">
            {t('delete')}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="qb-table w-full">
          <thead>
            <tr>
              <th className="text-left">{t('name')}</th>
              <th className="text-right">{t('grossSalary')}</th>
              <th className="text-right">{t('onaEmployeeAmt')}</th>
              <th className="text-right">{t('onaEmployerAmt')}</th>
              <th className="text-right">{t('ofatmaEmployerAmt')}</th>
              <th className="text-right">{t('iriWithheld')}</th>
              <th className="text-right">{t('netPay')}</th>
            </tr>
          </thead>
          <tbody>
            {(run.lines as (PayrollLine & { employee?: { first_name: string; last_name: string } })[]).map((l) => (
              <tr key={l.id}>
                <td className="font-medium">
                  {l.employee ? `${l.employee.first_name} ${l.employee.last_name}` : '—'}
                </td>
                <td className="qb-amount">{formatMoney(l.gross_salary_htg, 'HTG')}</td>
                <td className="qb-amount">{formatMoney(l.ona_employee_htg, 'HTG')}</td>
                <td className="qb-amount">{formatMoney(l.ona_employer_htg, 'HTG')}</td>
                <td className="qb-amount">{formatMoney(l.ofatma_employer_htg, 'HTG')}</td>
                <td className="qb-amount">{formatMoney(l.iri_withheld_htg, 'HTG')}</td>
                <td className="qb-amount font-semibold">{formatMoney(l.net_pay_htg, 'HTG')}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-bold" style={{ borderTop: '2px solid var(--qb-grid-border)' }}>
              <td>{t('total')}</td>
              <td className="qb-amount">{formatMoney(totals.gross, 'HTG')}</td>
              <td className="qb-amount">{formatMoney(totals.ona_employee, 'HTG')}</td>
              <td className="qb-amount">{formatMoney(totals.ona_employer, 'HTG')}</td>
              <td className="qb-amount">{formatMoney(totals.ofatma, 'HTG')}</td>
              <td className="qb-amount">{formatMoney(totals.iri, 'HTG')}</td>
              <td className="qb-amount">{formatMoney(totals.net, 'HTG')}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="text-xs text-ink-400 mt-3">{t('iriPlaceholderWarning')}</p>
    </div>
  )
}
