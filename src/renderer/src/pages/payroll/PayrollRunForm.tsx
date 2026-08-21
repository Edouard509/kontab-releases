import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { addDays, todayStr } from '../../lib/format'
import type { Employee } from '../../../../shared/types'

// Creates a payroll run for a chosen pay date/period and a set of active
// employees - the backend (payroll.ts's computePayrollLine) does the actual
// IRI/ONA/OFATMA math; this just collects the inputs and lets the user
// deselect anyone who shouldn't be in this particular run.
export default function PayrollRunForm(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const navigate = useNavigate()

  const [employees, setEmployees] = useState<Employee[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [payDate, setPayDate] = useState(todayStr())
  const [periodStart, setPeriodStart] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)
  )
  const [periodEnd, setPeriodEnd] = useState(addDays(todayStr(), 0))

  useEffect(() => {
    if (!activeCompany) return
    window.api.employees.list(activeCompany.id).then((list) => {
      const emps = list as Employee[]
      setEmployees(emps)
      setSelected(new Set(emps.map((e) => e.id)))
    })
  }, [activeCompany])

  const toggle = (id: string): void =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const handleSubmit = async (): Promise<void> => {
    if (!activeCompany || selected.size === 0) return
    const run = (await window.api.payroll.create(activeCompany.id, {
      pay_date: payDate,
      period_start: periodStart,
      period_end: periodEnd,
      employee_ids: Array.from(selected)
    })) as { id: string }
    navigate(`/payroll/runs/${run.id}`)
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-lg font-bold text-ink-900 mb-4">{t('newPayrollRun')}</h1>
      <div className="qb-panel">
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">{t('periodStart')}</label>
              <input
                className="qb-input w-full"
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
              />
            </div>
            <div>
              <label className="label">{t('periodEnd')}</label>
              <input
                className="qb-input w-full"
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
              />
            </div>
            <div>
              <label className="label">{t('payDate')}</label>
              <input
                className="qb-input w-full"
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label mb-1">{t('employees')}</label>
            <div className="border border-[var(--qb-input-border)] max-h-64 overflow-y-auto">
              {employees.map((e) => (
                <label key={e.id} className="flex items-center gap-2 px-3 py-1.5 text-sm border-b border-ink-100 last:border-b-0">
                  <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggle(e.id)} />
                  <span>
                    {e.first_name} {e.last_name}
                  </span>
                </label>
              ))}
              {employees.length === 0 && <div className="px-3 py-4 text-sm text-ink-400">{t('noData')}</div>}
            </div>
          </div>

          <p className="text-xs text-ink-400">{t('iriPlaceholderWarning')}</p>

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="qb-btn-secondary flex-1">
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={selected.size === 0}
              className="qb-btn-primary flex-1"
            >
              {t('generate')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
