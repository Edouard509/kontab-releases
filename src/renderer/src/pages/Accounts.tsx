import React, { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import type { Account, TaxRate } from '../../../shared/types'

const TYPE_LABELS: Record<string, string> = {
  asset: 'asset',
  liability: 'liability',
  equity: 'equity',
  income: 'income',
  expense: 'expenseType'
}

export default function AccountsPage(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [taxRates, setTaxRates] = useState<TaxRate[]>([])
  const [newAccount, setNewAccount] = useState({ code: '', name: '', type: 'expense' })
  const [newTax, setNewTax] = useState({ name: '', rate: 0 })

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    setAccounts((await window.api.accounts.list(activeCompany.id)) as Account[])
    setTaxRates((await window.api.taxRates.list(activeCompany.id)) as TaxRate[])
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  const handleAddAccount = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeCompany || !newAccount.code || !newAccount.name) return
    await window.api.accounts.create(activeCompany.id, newAccount)
    setNewAccount({ code: '', name: '', type: 'expense' })
    load()
  }

  const handleAddTax = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeCompany || !newTax.name) return
    await window.api.taxRates.create(activeCompany.id, newTax)
    setNewTax({ name: '', rate: 0 })
    load()
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink-900 mb-6">{t('chartOfAccounts')}</h1>
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">{t('accountCode')}</th>
                <th className="text-left px-4 py-3">{t('name')}</th>
                <th className="text-left px-4 py-3">{t('accountType')}</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} className="border-t border-ink-100">
                  <td className="px-4 py-2.5 text-ink-500">{a.code}</td>
                  <td className="px-4 py-2.5 font-medium">{a.name}</td>
                  <td className="px-4 py-2.5 text-ink-500">{t(TYPE_LABELS[a.type])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={handleAddAccount} className="card p-4 mt-4 flex gap-3 items-end">
          <div className="w-24">
            <label className="label">{t('accountCode')}</label>
            <input
              className="input"
              value={newAccount.code}
              onChange={(e) => setNewAccount((f) => ({ ...f, code: e.target.value }))}
            />
          </div>
          <div className="flex-1">
            <label className="label">{t('name')}</label>
            <input
              className="input"
              value={newAccount.name}
              onChange={(e) => setNewAccount((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="w-40">
            <label className="label">{t('accountType')}</label>
            <select
              className="input"
              value={newAccount.type}
              onChange={(e) => setNewAccount((f) => ({ ...f, type: e.target.value }))}
            >
              <option value="asset">{t('asset')}</option>
              <option value="liability">{t('liability')}</option>
              <option value="equity">{t('equity')}</option>
              <option value="income">{t('income')}</option>
              <option value="expense">{t('expenseType')}</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">
            + {t('save')}
          </button>
        </form>
      </div>

      <div>
        <h2 className="text-xl font-bold text-ink-900 mb-4">{t('taxRates')}</h2>
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">{t('name')}</th>
                <th className="text-right px-4 py-3">{t('taxRate')}</th>
              </tr>
            </thead>
            <tbody>
              {taxRates.map((r) => (
                <tr key={r.id} className="border-t border-ink-100">
                  <td className="px-4 py-2.5 font-medium">{r.name}</td>
                  <td className="px-4 py-2.5 text-right">{r.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={handleAddTax} className="card p-4 mt-4 flex gap-3 items-end">
          <div className="flex-1">
            <label className="label">{t('name')}</label>
            <input
              className="input"
              value={newTax.name}
              onChange={(e) => setNewTax((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="w-32">
            <label className="label">{t('taxRate')} (%)</label>
            <input
              className="input"
              type="number"
              step="0.01"
              value={newTax.rate}
              onChange={(e) => setNewTax((f) => ({ ...f, rate: Number(e.target.value) }))}
            />
          </div>
          <button type="submit" className="btn-primary">
            + {t('save')}
          </button>
        </form>
      </div>
    </div>
  )
}
