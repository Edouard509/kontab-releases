import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'
import StatusBadge from '../components/StatusBadge'
import type { Bill } from '../../../shared/types'

type BillRow = Bill & { vendor_name: string }

export default function Bills(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [bills, setBills] = useState<BillRow[]>([])
  const [statusFilter, setStatusFilter] = useState('all')

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    const list = (await window.api.bills.list(activeCompany.id)) as BillRow[]
    setBills(list)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  const filtered = bills.filter((b) => statusFilter === 'all' || b.status === statusFilter)

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-ink-900">{t('bills')}</h1>
        <Link to="/bills/new" className="qb-btn-primary">
          + {t('newBill')}
        </Link>
      </div>

      <div className="flex gap-1.5 mb-3">
        {['all', 'draft', 'open', 'partial', 'paid', 'overdue'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-2.5 py-1 text-xs font-medium border ${
              statusFilter === s
                ? 'bg-brand-700 text-white border-brand-700'
                : 'bg-white border-ink-200 text-ink-600'
            }`}
          >
            {t(s)}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="qb-table w-full">
          <thead>
            <tr>
              <th className="text-left">{t('number')}</th>
              <th className="text-left">{t('vendor')}</th>
              <th className="text-left">{t('billDate')}</th>
              <th className="text-left">{t('dueDate')}</th>
              <th className="text-right">{t('total')}</th>
              <th className="text-right">{t('balanceDue')}</th>
              <th className="text-right">{t('status')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-ink-400">
                  {t('noData')}
                </td>
              </tr>
            )}
            {filtered.map((b) => (
              <tr
                key={b.id}
                className="cursor-pointer"
                onClick={() => (window.location.hash = `#/bills/${b.id}`)}
              >
                <td className="font-medium text-brand-700">{b.number}</td>
                <td className="text-ink-700">{b.vendor_name}</td>
                <td className="text-ink-500">{b.bill_date}</td>
                <td className="text-ink-500">{b.due_date ?? '-'}</td>
                <td className="qb-amount">{formatMoney(b.total, b.currency)}</td>
                <td className="qb-amount">{formatMoney(b.total - b.amount_paid, b.currency)}</td>
                <td className="text-right">
                  <StatusBadge status={b.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
