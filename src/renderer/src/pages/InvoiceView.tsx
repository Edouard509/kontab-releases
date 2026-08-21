import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatMoney, todayStr } from '../lib/format'
import StatusBadge from '../components/StatusBadge'
import type { InvoiceWithItems, Payment } from '../../../shared/types'

export default function InvoiceView(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState<InvoiceWithItems | null>(null)
  const [showPayment, setShowPayment] = useState(false)
  const [payAmount, setPayAmount] = useState(0)
  const [payDate, setPayDate] = useState(todayStr())
  const [payMethod, setPayMethod] = useState('cash')
  const [payRef, setPayRef] = useState('')

  const load = async (): Promise<void> => {
    if (!activeCompany || !id) return
    const inv = (await window.api.invoices.get(activeCompany.id, id)) as InvoiceWithItems
    setInvoice(inv)
    if (inv) setPayAmount(Math.round((inv.total - inv.amount_paid) * 100) / 100)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany, id])

  if (!invoice) return <div className="text-ink-400">…</div>

  const balance = Math.round((invoice.total - invoice.amount_paid) * 100) / 100

  const handleDelete = async (): Promise<void> => {
    if (!activeCompany || !id) return
    if (!confirm(t('confirmDelete'))) return
    await window.api.invoices.delete(activeCompany.id, id)
    navigate('/invoices')
  }

  const handleExport = async (): Promise<void> => {
    if (!activeCompany || !id) return
    await window.api.pdf.exportInvoice(activeCompany.id, id)
  }

  const handleRecordPayment = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeCompany || !id) return
    await window.api.payments.create(activeCompany.id, {
      invoice_id: id,
      date: payDate,
      amount: payAmount,
      currency: invoice.currency,
      exchange_rate: invoice.exchange_rate,
      method: payMethod,
      reference: payRef || null,
      notes: null
    })
    setShowPayment(false)
    load()
  }

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{invoice.number}</h1>
          <div className="text-sm text-ink-500 mt-1">{invoice.contact?.name}</div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={invoice.status} />
          <Link to={`/invoices/${id}/edit`} className="btn-secondary">
            {t('edit')}
          </Link>
          <button onClick={handleExport} className="btn-secondary">
            {t('exportPdf')}
          </button>
          <button onClick={handleDelete} className="btn-secondary text-red-500">
            {t('delete')}
          </button>
        </div>
      </div>

      <div className="card p-6 mb-4">
        <div className="grid grid-cols-3 gap-4 text-sm mb-6">
          <div>
            <div className="text-ink-400 text-xs mb-1">{t('issueDate')}</div>
            <div className="font-medium">{invoice.issue_date}</div>
          </div>
          <div>
            <div className="text-ink-400 text-xs mb-1">{t('dueDate')}</div>
            <div className="font-medium">{invoice.due_date ?? '-'}</div>
          </div>
          <div>
            <div className="text-ink-400 text-xs mb-1">{t('currency')}</div>
            <div className="font-medium">{invoice.currency}</div>
          </div>
        </div>

        <table className="w-full text-sm mb-4">
          <thead className="text-ink-400 text-xs uppercase border-b border-ink-100">
            <tr>
              <th className="text-left py-2">{t('description')}</th>
              <th className="text-right py-2">{t('quantity')}</th>
              <th className="text-right py-2">{t('unitPrice')}</th>
              <th className="text-right py-2">{t('amount')}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((it) => (
              <tr key={it.id} className="border-b border-ink-50">
                <td className="py-2">{it.description}</td>
                <td className="py-2 text-right">{it.quantity}</td>
                <td className="py-2 text-right">{formatMoney(it.unit_price, invoice.currency)}</td>
                <td className="py-2 text-right font-medium">{formatMoney(it.amount, invoice.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-64 space-y-1.5 text-sm">
            <div className="flex justify-between text-ink-600">
              <span>{t('subtotal')}</span>
              <span>{formatMoney(invoice.subtotal, invoice.currency)}</span>
            </div>
            <div className="flex justify-between text-ink-600">
              <span>{t('tax')}</span>
              <span>{formatMoney(invoice.tax_amount, invoice.currency)}</span>
            </div>
            <div className="flex justify-between font-bold text-ink-900 border-t border-ink-200 pt-1">
              <span>{t('total')}</span>
              <span>{formatMoney(invoice.total, invoice.currency)}</span>
            </div>
            <div className="flex justify-between text-ink-500">
              <span>{t('amountPaid')}</span>
              <span>{formatMoney(invoice.amount_paid, invoice.currency)}</span>
            </div>
            <div className="flex justify-between font-bold text-brand-700">
              <span>{t('balanceDue')}</span>
              <span>{formatMoney(balance, invoice.currency)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-ink-800">{t('payments')}</h2>
          {balance > 0 && (
            <button onClick={() => setShowPayment(!showPayment)} className="btn-primary text-sm">
              + {t('recordPayment')}
            </button>
          )}
        </div>

        {showPayment && (
          <form onSubmit={handleRecordPayment} className="grid grid-cols-4 gap-3 mb-4 items-end">
            <div>
              <label className="label">{t('amount')}</label>
              <input
                className="input"
                type="number"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label">{t('paymentDate')}</label>
              <input className="input" type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
            </div>
            <div>
              <label className="label">{t('paymentMethod')}</label>
              <select className="input" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                {['cash', 'check', 'transfer', 'card', 'mobile', 'other'].map((m) => (
                  <option key={m} value={m}>
                    {t(m)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t('reference')}</label>
              <input className="input" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
            </div>
            <div className="col-span-4">
              <button type="submit" className="btn-primary">
                {t('save')}
              </button>
            </div>
          </form>
        )}

        {!invoice.payments?.length ? (
          <div className="text-sm text-ink-400 py-4 text-center">{t('noData')}</div>
        ) : (
          <table className="w-full text-sm">
            <tbody>
              {(invoice.payments as Payment[]).map((p) => (
                <tr key={p.id} className="border-t border-ink-100">
                  <td className="py-2">{p.date}</td>
                  <td className="py-2 text-ink-500">{t(p.method)}</td>
                  <td className="py-2 text-ink-500">{p.reference}</td>
                  <td className="py-2 text-right font-medium">{formatMoney(p.amount, p.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
