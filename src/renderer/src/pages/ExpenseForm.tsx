import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { todayStr } from '../lib/format'
import type { Account, Contact, Expense } from '../../../shared/types'

export default function ExpenseForm(): React.JSX.Element {
  const { activeCompany, settings, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [vendors, setVendors] = useState<Contact[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [form, setForm] = useState({
    date: todayStr(),
    vendor_id: '',
    account_id: '',
    description: '',
    amount: 0,
    tax_amount: 0,
    currency: 'HTG',
    exchange_rate: 1,
    payment_method: 'cash',
    reference: '',
    status: 'paid' as 'paid' | 'unpaid'
  })

  useEffect(() => {
    if (!activeCompany) return
    window.api.contacts.list(activeCompany.id, 'vendor').then((v) => setVendors(v as Contact[]))
    window.api.accounts.list(activeCompany.id).then((a) => {
      const list = (a as Account[]).filter((acc) => acc.type === 'expense')
      setAccounts(list)
    })
    if (settings) setForm((f) => ({ ...f, currency: settings.base_currency }))
  }, [activeCompany, settings])

  useEffect(() => {
    if (!activeCompany || !id) return
    window.api.expenses.get(activeCompany.id, id).then((e) => {
      const exp = e as Expense | undefined
      if (exp) {
        setForm({
          date: exp.date,
          vendor_id: exp.vendor_id ?? '',
          account_id: exp.account_id ?? '',
          description: exp.description ?? '',
          amount: exp.amount,
          tax_amount: exp.tax_amount,
          currency: exp.currency,
          exchange_rate: exp.exchange_rate,
          payment_method: exp.payment_method,
          reference: exp.reference ?? '',
          status: exp.status
        })
      }
    })
  }, [activeCompany, id])

  const set = (key: string, value: unknown): void => setForm((f) => ({ ...f, [key]: value }))

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeCompany) return
    const payload = {
      ...form,
      vendor_id: form.vendor_id || null,
      account_id: form.account_id || null,
      reference: form.reference || null
    }
    if (isEdit && id) {
      await window.api.expenses.update(activeCompany.id, id, payload)
    } else {
      await window.api.expenses.create(activeCompany.id, payload)
    }
    navigate('/expenses')
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-ink-900 mb-6">
        {isEdit ? t('edit') : t('newExpense')}
      </h1>
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">{t('date')}</label>
            <input className="input" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </div>
          <div>
            <label className="label">{t('vendor')}</label>
            <select className="input" value={form.vendor_id} onChange={(e) => set('vendor_id', e.target.value)}>
              <option value="">—</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label">{t('accounts')}</label>
          <select className="input" value={form.account_id} onChange={(e) => set('account_id', e.target.value)}>
            <option value="">—</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">{t('description')}</label>
          <input className="input" value={form.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">{t('amount')}</label>
            <input
              className="input"
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => set('amount', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">{t('tax')}</label>
            <input
              className="input"
              type="number"
              step="0.01"
              value={form.tax_amount}
              onChange={(e) => set('tax_amount', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">{t('currency')}</label>
            <input
              className="input"
              value={form.currency}
              onChange={(e) => set('currency', e.target.value.toUpperCase())}
              maxLength={3}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">{t('paymentMethod')}</label>
            <select
              className="input"
              value={form.payment_method}
              onChange={(e) => set('payment_method', e.target.value)}
            >
              {['cash', 'check', 'transfer', 'card', 'mobile', 'other'].map((m) => (
                <option key={m} value={m}>
                  {t(m)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('status')}</label>
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="paid">{t('paid')}</option>
              <option value="unpaid">{t('unpaid')}</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label">{t('reference')}</label>
          <input className="input" value={form.reference} onChange={(e) => set('reference', e.target.value)} />
        </div>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">
            {t('cancel')}
          </button>
          <button type="submit" className="btn-primary flex-1">
            {t('save')}
          </button>
        </div>
      </form>
    </div>
  )
}
