import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { formatMoney } from '../../lib/format'
import type { Employee } from '../../../../shared/types'

export default function Employees(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [employees, setEmployees] = useState<Employee[]>([])

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    const list = (await window.api.employees.list(activeCompany.id)) as Employee[]
    setEmployees(list)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  const handleArchive = async (id: string): Promise<void> => {
    if (!activeCompany) return
    if (!confirm(t('confirmDelete'))) return
    await window.api.employees.archive(activeCompany.id, id)
    load()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-ink-900">{t('employees')}</h1>
        <div className="flex gap-2">
          <Link to="/payroll/runs" className="qb-btn-secondary">
            {t('payrollRuns')}
          </Link>
          <Link to="/payroll/employees/new" className="qb-btn-primary">
            + {t('newEmployee')}
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="qb-table w-full">
          <thead>
            <tr>
              <th className="text-left">{t('name')}</th>
              <th className="text-left">{t('nif')}</th>
              <th className="text-right">{t('baseSalary')}</th>
              <th className="text-left">{t('payFrequency')}</th>
              <th className="text-left">{t('riskCategory')}</th>
              <th className="text-right">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {employees.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-8 text-ink-400">
                  {t('noData')}
                </td>
              </tr>
            )}
            {employees.map((e) => (
              <tr key={e.id}>
                <td className="font-medium">
                  {e.first_name} {e.last_name}
                </td>
                <td className="text-ink-500">{e.nif}</td>
                <td className="qb-amount">{formatMoney(e.base_salary_htg, 'HTG')}</td>
                <td className="text-ink-500">{t(e.pay_frequency)}</td>
                <td className="text-ink-500">{t(e.ofatma_risk_category)}</td>
                <td className="text-right space-x-3">
                  <Link to={`/payroll/employees/${e.id}/edit`} className="text-brand-600 hover:underline">
                    {t('edit')}
                  </Link>
                  <button onClick={() => handleArchive(e.id)} className="text-red-500 hover:underline">
                    {t('archive')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
