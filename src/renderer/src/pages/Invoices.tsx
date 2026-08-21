import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'
import StatusBadge from '../components/StatusBadge'
import type { Invoice } from '../../../shared/types'

type InvoiceRow = Invoice & { contact_name: string }

export default function Invoices(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [statusFilter, setStatusFilter] = useState('all')

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    const list = (await window.api.invoices.list(activeCompany.id)) as InvoiceRow[]
    setInvoices(list)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  const filtered = invoices.filter((i) => statusFilter === 'all' || i.status === statusFilter)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-ink-900">{t('invoices')}</h1>
        <Link to="/invoices/new" className="btn-primary">
          + {t('newInvoice')}
        </Link>
      </div>

      <div className="flex gap-2 mb-4">
        {['all', 'draft', 'sent', 'partial', 'paid', 'overdue'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              statusFilter === s ? 'bg-brand-700 text-white' : 'bg-white border border-ink-200 text-ink-600'
            }`}
          >
            {t(s)}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">{t('number')}</th>
              <th className="text-left px-4 py-3">{t('customer')}</th>
              <th className="text-left px-4 py-3">{t('issueDate')}</th>
              <th className="text-left px-4 py-3">{t('dueDate')}</th>
              <th className="text-right px-4 py-3">{t('total')}</th>
              <th className="text-right px-4 py-3">{t('balanceDue')}</th>
              <th className="text-right px-4 py-3">{t('status')}</th>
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
            {filtered.map((inv) => (
              <tr
                key={inv.id}
                className="border-t border-ink-100 hover:bg-ink-50 cursor-pointer"
                onClick={() => (window.location.hash = `#/invoices/${inv.id}`)}
              >
                <td className="px-4 py-3 font-medium text-brand-700">{inv.number}</td>
                <td className="px-4 py-3 text-ink-700">{inv.contact_name}</td>
                <td className="px-4 py-3 text-ink-500">{inv.issue_date}</td>
                <td className="px-4 py-3 text-ink-500">{inv.due_date ?? '-'}</td>
                <td className="px-4 py-3 text-right font-medium">
                  {formatMoney(inv.total, inv.currency)}
                </td>
                <td className="px-4 py-3 text-right text-ink-600">
                  {formatMoney(inv.total - inv.amount_paid, inv.currency)}
                </td>
                <td className="px-4 py-3 text-right">
                  <StatusBadge status={inv.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
