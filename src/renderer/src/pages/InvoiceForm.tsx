import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { todayStr, addDays, formatMoney } from '../lib/format'
import type { Account, Contact, InvoiceWithItems, TaxRate } from '../../../shared/types'

interface LineItem {
  description: string
  quantity: number
  unit_price: number
  account_id: string
  tax_rate_id: string
}

const emptyLine = (): LineItem => ({
  description: '',
  quantity: 1,
  unit_price: 0,
  account_id: '',
  tax_rate_id: ''
})

export default function InvoiceForm(): React.JSX.Element {
  const { activeCompany, settings, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [contacts, setContacts] = useState<Contact[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [taxRates, setTaxRates] = useState<TaxRate[]>([])
  const [contactId, setContactId] = useState('')
  const [issueDate, setIssueDate] = useState(todayStr())
  const [dueDate, setDueDate] = useState(addDays(todayStr(), 30))
  const [currency, setCurrency] = useState('HTG')
  const [exchangeRate, setExchangeRate] = useState(1)
  const [notes, setNotes] = useState('')
  const [terms, setTerms] = useState('')
  const [items, setItems] = useState<LineItem[]>([emptyLine()])

  useEffect(() => {
    if (!activeCompany) return
    window.api.contacts.list(activeCompany.id, 'customer').then((c) => setContacts(c as Contact[]))
    window.api.accounts.list(activeCompany.id).then((a) => {
      const list = a as Account[]
      setAccounts(list)
    })
    window.api.taxRates.list(activeCompany.id).then((r) => {
      const list = r as TaxRate[]
      setTaxRates(list)
    })
    if (settings) setCurrency(settings.base_currency)
  }, [activeCompany, settings])

  useEffect(() => {
    if (!activeCompany || !id) return
    window.api.invoices.get(activeCompany.id, id).then((inv) => {
      const invoice = inv as InvoiceWithItems | undefined
      if (!invoice) return
      setContactId(invoice.contact_id)
      setIssueDate(invoice.issue_date)
      setDueDate(invoice.due_date ?? '')
      setCurrency(invoice.currency)
      setExchangeRate(invoice.exchange_rate)
      setNotes(invoice.notes ?? '')
      setTerms(invoice.terms ?? '')
      setItems(
        invoice.items.map((it) => ({
          description: it.description,
          quantity: it.quantity,
          unit_price: it.unit_price,
          account_id: it.account_id ?? '',
          tax_rate_id: it.tax_rate_id ?? ''
        }))
      )
    })
  }, [activeCompany, id])

  const updateItem = (idx: number, patch: Partial<LineItem>): void => {
    setItems((list) => list.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  const addLine = (): void => setItems((list) => [...list, emptyLine()])
  const removeLine = (idx: number): void =>
    setItems((list) => (list.length > 1 ? list.filter((_, i) => i !== idx) : list))

  const taxMap = new Map(taxRates.map((r) => [r.id, r.rate]))
  let subtotal = 0
  let taxAmount = 0
  for (const it of items) {
    const lineAmount = (it.quantity || 0) * (it.unit_price || 0)
    subtotal += lineAmount
    if (it.tax_rate_id) taxAmount += lineAmount * ((taxMap.get(it.tax_rate_id) ?? 0) / 100)
  }
  const total = subtotal + taxAmount

  const buildPayload = (status?: 'draft' | 'sent') => ({
    contact_id: contactId,
    issue_date: issueDate,
    due_date: dueDate || null,
    currency,
    exchange_rate: exchangeRate,
    notes,
    terms,
    status,
    items: items
      .filter((it) => it.description.trim())
      .map((it) => ({
        description: it.description,
        quantity: Number(it.quantity) || 0,
        unit_price: Number(it.unit_price) || 0,
        account_id: it.account_id || null,
        tax_rate_id: it.tax_rate_id || null
      }))
  })

  const handleSave = async (status: 'draft' | 'sent'): Promise<void> => {
    if (!activeCompany || !contactId || items.every((it) => !it.description.trim())) return
    const payload = buildPayload(status)
    if (isEdit && id) {
      await window.api.invoices.update(activeCompany.id, id, payload)
      navigate(`/invoices/${id}`)
    } else {
      const inv = (await window.api.invoices.create(activeCompany.id, payload)) as { id: string }
      navigate(`/invoices/${inv.id}`)
    }
  }

  const incomeAccounts = accounts.filter((a) => a.type === 'income')

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold text-ink-900 mb-6">
        {isEdit ? t('edit') : t('newInvoice')}
      </h1>

      <div className="card p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          <div className="col-span-2">
            <label className="label">{t('customer')}</label>
            <select className="input" value={contactId} onChange={(e) => setContactId(e.target.value)}>
              <option value="">—</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('currency')}</label>
            <input className="input" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} maxLength={3} />
          </div>
          <div>
            <label className="label">{t('exchangeRate')}</label>
            <input
              className="input"
              type="number"
              step="0.0001"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">{t('issueDate')}</label>
            <input
              className="input"
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
            />
          </div>
          <div>
            <label className="label">{t('dueDate')}</label>
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label mb-2">{t('items')}</label>
          <div className="border border-ink-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-3 py-2 w-2/5">{t('description')}</th>
                  <th className="text-left px-3 py-2">{t('quantity')}</th>
                  <th className="text-left px-3 py-2">{t('unitPrice')}</th>
                  <th className="text-left px-3 py-2">{t('accounts')}</th>
                  <th className="text-left px-3 py-2">{t('tax')}</th>
                  <th className="text-right px-3 py-2">{t('amount')}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={idx} className="border-t border-ink-100">
                    <td className="px-2 py-2">
                      <input
                        className="input"
                        value={it.description}
                        onChange={(e) => updateItem(idx, { description: e.target.value })}
                        placeholder={t('description')}
                      />
                    </td>
                    <td className="px-2 py-2 w-24">
                      <input
                        className="input"
                        type="number"
                        min="0"
                        step="0.01"
                        value={it.quantity}
                        onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                      />
                    </td>
                    <td className="px-2 py-2 w-32">
                      <input
                        className="input"
                        type="number"
                        min="0"
                        step="0.01"
                        value={it.unit_price}
                        onChange={(e) => updateItem(idx, { unit_price: Number(e.target.value) })}
                      />
                    </td>
                    <td className="px-2 py-2 w-40">
                      <select
                        className="input"
                        value={it.account_id}
                        onChange={(e) => updateItem(idx, { account_id: e.target.value })}
                      >
                        <option value="">—</option>
                        {incomeAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2 w-32">
                      <select
                        className="input"
                        value={it.tax_rate_id}
                        onChange={(e) => updateItem(idx, { tax_rate_id: e.target.value })}
                      >
                        <option value="">—</option>
                        {taxRates.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.rate}%)
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 text-right font-medium">
                      {formatMoney((it.quantity || 0) * (it.unit_price || 0), currency)}
                    </td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="text-red-400 hover:text-red-600"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={addLine} className="text-sm text-brand-600 mt-2 hover:underline">
            + {t('addItem')}
          </button>
        </div>

        <div className="flex justify-end">
          <div className="w-64 space-y-1.5 text-sm">
            <div className="flex justify-between text-ink-600">
              <span>{t('subtotal')}</span>
              <span>{formatMoney(subtotal, currency)}</span>
            </div>
            <div className="flex justify-between text-ink-600">
              <span>{t('tax')}</span>
              <span>{formatMoney(taxAmount, currency)}</span>
            </div>
            <div className="flex justify-between font-bold text-ink-900 text-base pt-1 border-t border-ink-200">
              <span>{t('total')}</span>
              <span>{formatMoney(total, currency)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">{t('notes')}</label>
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div>
            <label className="label">{t('terms')}</label>
            <textarea className="input" rows={3} value={terms} onChange={(e) => setTerms(e.target.value)} />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">
            {t('cancel')}
          </button>
          <button type="button" onClick={() => handleSave('draft')} className="btn-secondary flex-1">
            {t('saveDraft')}
          </button>
          <button type="button" onClick={() => handleSave('sent')} className="btn-primary flex-1">
            {t('saveSend')}
          </button>
        </div>
      </div>
    </div>
  )
}
