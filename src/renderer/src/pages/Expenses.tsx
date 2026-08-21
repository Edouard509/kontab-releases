import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'
import StatusBadge from '../components/StatusBadge'

interface ExpenseRow {
  id: string
  date: string
  vendor_name: string | null
  account_name: string | null
  description: string | null
  amount: number
  tax_amount: number
  currency: string
  status: string
}

export default function Expenses(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [expenses, setExpenses] = useState<ExpenseRow[]>([])

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    const list = (await window.api.expenses.list(activeCompany.id)) as ExpenseRow[]
    setExpenses(list)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  const handleDelete = async (id: string): Promise<void> => {
    if (!activeCompany) return
    if (!confirm(t('confirmDelete'))) return
    await window.api.expenses.delete(activeCompany.id, id)
    load()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-ink-900">{t('expenses')}</h1>
        <Link to="/expenses/new" className="btn-primary">
          + {t('newExpense')}
        </Link>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">{t('date')}</th>
              <th className="text-left px-4 py-3">{t('vendor')}</th>
              <th className="text-left px-4 py-3">{t('accounts')}</th>
              <th className="text-left px-4 py-3">{t('description')}</th>
              <th className="text-right px-4 py-3">{t('amount')}</th>
              <th className="text-right px-4 py-3">{t('status')}</th>
              <th className="text-right px-4 py-3">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-ink-400">
                  {t('noData')}
                </td>
              </tr>
            )}
            {expenses.map((ex) => (
              <tr key={ex.id} className="border-t border-ink-100 hover:bg-ink-50">
                <td className="px-4 py-3 text-ink-500">{ex.date}</td>
                <td className="px-4 py-3 text-ink-700">{ex.vendor_name ?? '-'}</td>
                <td className="px-4 py-3 text-ink-500">{ex.account_name ?? '-'}</td>
                <td className="px-4 py-3 text-ink-500">{ex.description}</td>
                <td className="px-4 py-3 text-right font-medium">
                  {formatMoney(ex.amount + ex.tax_amount, ex.currency)}
                </td>
                <td className="px-4 py-3 text-right">
                  <StatusBadge status={ex.status} />
                </td>
                <td className="px-4 py-3 text-right space-x-3">
                  <Link to={`/expenses/${ex.id}/edit`} className="text-brand-600 hover:underline">
                    {t('edit')}
                  </Link>
                  <button onClick={() => handleDelete(ex.id)} className="text-red-500 hover:underline">
                    {t('delete')}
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
