import React, { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'
import StatusBadge from '../components/StatusBadge'
import type { Invoice, MobilePaymentProvider, MobilePaymentTransaction } from '../../../shared/types'

type Row = MobilePaymentTransaction & { invoice_number: string | null }

// Groundwork only - see main/ipc/mobilePayments.ts's module doc. Initiating
// a transaction here just logs the request locally; nothing calls MonCash/
// Natcash yet. Marking one completed does post a real payment though, the
// same way an automated confirmation eventually will.
export default function MobilePayments(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [rows, setRows] = useState<Row[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [showNew, setShowNew] = useState(false)
  const [invoiceId, setInvoiceId] = useState('')
  const [provider, setProvider] = useState<MobilePaymentProvider>('moncash')
  const [phone, setPhone] = useState('')

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    const list = (await window.api.mobilePayments.list(activeCompany.id)) as Row[]
    setRows(list)
  }

  useEffect(() => {
    load()
    if (activeCompany) {
      window.api.invoices.list(activeCompany.id).then((list) => {
        const all = list as (Invoice & { contact_name: string })[]
        setInvoices(all.filter((i) => i.total - i.amount_paid > 0))
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  const handleInitiate = async (): Promise<void> => {
    if (!activeCompany || !invoiceId) return
    await window.api.mobilePayments.initiate(activeCompany.id, {
      invoice_id: invoiceId,
      provider,
      phone_number: phone || null
    })
    setShowNew(false)
    setInvoiceId('')
    setPhone('')
    load()
  }

  const handleMarkCompleted = async (id: string): Promise<void> => {
    if (!activeCompany) return
    const ref = prompt(t('provider') + ' transaction ID?') ?? undefined
    await window.api.mobilePayments.markCompleted(activeCompany.id, id, ref || undefined)
    load()
  }

  const handleMarkFailed = async (id: string): Promise<void> => {
    if (!activeCompany) return
    await window.api.mobilePayments.markFailed(activeCompany.id, id, 'failed')
    load()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-ink-900">{t('mobilePayments')}</h1>
        <button type="button" onClick={() => setShowNew(!showNew)} className="qb-btn-primary">
          + {t('newMobilePayment')}
        </button>
      </div>

      <p className="text-xs text-ink-400 mb-4">{t('mobilePaymentsHelp')}</p>

      {showNew && (
        <div className="qb-panel mb-4">
          <div className="p-4 grid grid-cols-4 gap-3 items-end">
            <div className="col-span-2">
              <label className="label">{t('invoices')}</label>
              <select className="qb-input w-full" value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)}>
                <option value="">—</option>
                {invoices.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.number} — {formatMoney(i.total - i.amount_paid, i.currency)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t('provider')}</label>
              <select
                className="qb-input w-full"
                value={provider}
                onChange={(e) => setProvider(e.target.value as MobilePaymentProvider)}
              >
                <option value="moncash">MonCash</option>
                <option value="natcash">Natcash</option>
              </select>
            </div>
            <div>
              <label className="label">{t('phone')}</label>
              <input className="qb-input w-full" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="col-span-4">
              <button type="button" onClick={handleInitiate} disabled={!invoiceId} className="qb-btn-primary">
                {t('initiate')}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="qb-table w-full">
          <thead>
            <tr>
              <th className="text-left">{t('date')}</th>
              <th className="text-left">{t('provider')}</th>
              <th className="text-left">{t('invoices')}</th>
              <th className="text-left">{t('phone')}</th>
              <th className="text-right">{t('amount')}</th>
              <th className="text-right">{t('status')}</th>
              <th className="text-right">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center py-8 text-ink-400">
                  {t('noData')}
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="text-ink-500">{r.created_at?.slice(0, 10)}</td>
                <td className="font-medium">{r.provider === 'moncash' ? 'MonCash' : 'Natcash'}</td>
                <td className="text-ink-500">{r.invoice_number ?? '—'}</td>
                <td className="text-ink-500">{r.phone_number ?? ''}</td>
                <td className="qb-amount">{formatMoney(r.amount, r.currency)}</td>
                <td className="text-right">
                  <StatusBadge status={r.status} />
                </td>
                <td className="text-right space-x-2">
                  {r.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleMarkCompleted(r.id)}
                        className="text-brand-600 hover:underline text-xs"
                      >
                        {t('markCompleted')}
                      </button>
                      <button onClick={() => handleMarkFailed(r.id)} className="text-red-500 hover:underline text-xs">
                        {t('markFailed')}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
