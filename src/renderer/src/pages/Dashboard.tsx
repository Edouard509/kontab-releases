import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'
import StatusBadge from '../components/StatusBadge'
import type { DashboardSummary } from '../../../shared/types'

export default function Dashboard(): React.JSX.Element {
  const { activeCompany, settings, t } = useApp()
  const [data, setData] = useState<DashboardSummary | null>(null)
  const currency = settings?.base_currency || 'HTG'

  useEffect(() => {
    if (!activeCompany) return
    window.api.reports.dashboard(activeCompany.id).then((d) => setData(d as DashboardSummary))
  }, [activeCompany])

  const cards = [
    { key: 'totalReceivable', value: data?.totalReceivable ?? 0, color: 'text-brand-700' },
    { key: 'totalOverdue', value: data?.totalOverdue ?? 0, color: 'text-red-600' },
    { key: 'revenueThisMonth', value: data?.revenueThisMonth ?? 0, color: 'text-ink-800' },
    { key: 'expensesThisMonth', value: data?.expensesThisMonth ?? 0, color: 'text-ink-800' }
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-ink-900">{t('dashboard')}</h1>
        <Link to="/invoices/new" className="btn-primary">
          + {t('newInvoice')}
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.key} className="card p-5">
            <div className="text-xs font-medium text-ink-400 mb-1">{t(c.key)}</div>
            <div className={`text-xl font-bold ${c.color}`}>{formatMoney(c.value, currency)}</div>
          </div>
        ))}
      </div>

      <div className="card p-5 mb-6">
        <div className="text-xs font-medium text-ink-400 mb-1">{t('cashPosition')}</div>
        <div className="text-2xl font-bold text-ink-900">
          {formatMoney(data?.cashPosition ?? 0, currency)}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-ink-800">{t('recentInvoices')}</h2>
          <Link to="/invoices" className="text-sm text-brand-600 hover:underline">
            {t('invoices')} →
          </Link>
        </div>
        {!data?.recentInvoices?.length ? (
          <div className="text-sm text-ink-400 py-8 text-center">{t('noData')}</div>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {data.recentInvoices.map((inv) => (
                <tr key={inv.id} className="border-t border-ink-100">
                  <td className="py-2.5">
                    <Link to={`/invoices/${inv.id}`} className="font-medium text-brand-700 hover:underline">
                      {inv.number}
                    </Link>
                  </td>
                  <td className="py-2.5 text-ink-500">{inv.issue_date}</td>
                  <td className="py-2.5 text-right font-medium">
                    {formatMoney(inv.total, inv.currency)}
                  </td>
                  <td className="py-2.5 text-right w-28">
                    <StatusBadge status={inv.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
