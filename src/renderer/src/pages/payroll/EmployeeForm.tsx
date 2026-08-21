import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import type { Employee, OfatmaRiskCategory, PayFrequency } from '../../../../shared/types'

export default function EmployeeForm(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    nif: '',
    cin: '',
    hire_date: '',
    termination_date: '',
    base_salary_htg: 0,
    pay_frequency: 'monthly' as PayFrequency,
    ofatma_risk_category: 'low' as OfatmaRiskCategory
  })

  useEffect(() => {
    if (!activeCompany || !id) return
    window.api.employees.get(activeCompany.id, id).then((e) => {
      const emp = e as Employee | undefined
      if (!emp) return
      setForm({
        first_name: emp.first_name,
        last_name: emp.last_name,
        nif: emp.nif ?? '',
        cin: emp.cin ?? '',
        hire_date: emp.hire_date ?? '',
        termination_date: emp.termination_date ?? '',
        base_salary_htg: emp.base_salary_htg,
        pay_frequency: emp.pay_frequency,
        ofatma_risk_category: emp.ofatma_risk_category
      })
    })
  }, [activeCompany, id])

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]): void =>
    setForm((f) => ({ ...f, [key]: value }))

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeCompany) return
    const payload = {
      ...form,
      nif: form.nif || null,
      cin: form.cin || null,
      hire_date: form.hire_date || null,
      termination_date: form.termination_date || null
    }
    if (isEdit && id) {
      await window.api.employees.update(activeCompany.id, id, payload)
    } else {
      await window.api.employees.create(activeCompany.id, payload)
    }
    navigate('/payroll/employees')
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-lg font-bold text-ink-900 mb-4">{isEdit ? t('edit') : t('newEmployee')}</h1>
      <form onSubmit={handleSubmit} className="qb-panel">
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('firstName')}</label>
              <input
                className="qb-input w-full"
                value={form.first_name}
                onChange={(e) => set('first_name', e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label className="label">{t('lastName')}</label>
              <input
                className="qb-input w-full"
                value={form.last_name}
                onChange={(e) => set('last_name', e.target.value)}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('nif')}</label>
              <input className="qb-input w-full" value={form.nif} onChange={(e) => set('nif', e.target.value)} />
            </div>
            <div>
              <label className="label">{t('cin')}</label>
              <input className="qb-input w-full" value={form.cin} onChange={(e) => set('cin', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">{t('hireDate')}</label>
              <input
                className="qb-input w-full"
                type="date"
                value={form.hire_date}
                onChange={(e) => set('hire_date', e.target.value)}
              />
            </div>
            <div>
              <label className="label">{t('terminationDate')}</label>
              <input
                className="qb-input w-full"
                type="date"
                value={form.termination_date}
                onChange={(e) => set('termination_date', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label">{t('baseSalary')}</label>
              <input
                className="qb-input w-full"
                type="number"
                min="0"
                step="0.01"
                value={form.base_salary_htg}
                onChange={(e) => set('base_salary_htg', Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label">{t('payFrequency')}</label>
              <select
                className="qb-input w-full"
                value={form.pay_frequency}
                onChange={(e) => set('pay_frequency', e.target.value as PayFrequency)}
              >
                <option value="monthly">{t('monthly')}</option>
                <option value="biweekly">{t('biweekly')}</option>
                <option value="weekly">{t('weekly')}</option>
              </select>
            </div>
            <div>
              <label className="label">{t('riskCategory')}</label>
              <select
                className="qb-input w-full"
                value={form.ofatma_risk_category}
                onChange={(e) => set('ofatma_risk_category', e.target.value as OfatmaRiskCategory)}
              >
                <option value="low">{t('low')}</option>
                <option value="medium">{t('medium')}</option>
                <option value="high">{t('high')}</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="qb-btn-secondary flex-1">
              {t('cancel')}
            </button>
            <button type="submit" className="qb-btn-primary flex-1">
              {t('save')}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
