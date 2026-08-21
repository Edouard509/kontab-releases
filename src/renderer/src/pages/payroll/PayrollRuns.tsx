import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import StatusBadge from '../../components/StatusBadge'
import type { PayrollRun } from '../../../../shared/types'

export default function PayrollRuns(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [runs, setRuns] = useState<PayrollRun[]>([])

  useEffect(() => {
    if (!activeCompany) return
    window.api.payroll.list(activeCompany.id).then((r) => setRuns(r as PayrollRun[]))
  }, [activeCompany])

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-ink-900">{t('payrollRuns')}</h1>
        <div className="flex gap-2">
          <Link to="/payroll/employees" className="qb-btn-secondary">
            {t('employees')}
          </Link>
          <Link to="/payroll/runs/new" className="qb-btn-primary">
            + {t('newPayrollRun')}
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="qb-table w-full">
          <thead>
            <tr>
              <th className="text-left">{t('payDate')}</th>
              <th className="text-left">{t('periodStart')}</th>
              <th className="text-left">{t('periodEnd')}</th>
              <th className="text-right">{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {runs.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center py-8 text-ink-400">
                  {t('noData')}
                </td>
              </tr>
            )}
            {runs.map((r) => (
              <tr key={r.id} className="cursor-pointer" onClick={() => (window.location.hash = `#/payroll/runs/${r.id}`)}>
                <td className="font-medium text-brand-700">{r.pay_date}</td>
                <td className="text-ink-500">{r.period_start}</td>
                <td className="text-ink-500">{r.period_end}</td>
                <td className="text-right">
                  <StatusBadge status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
