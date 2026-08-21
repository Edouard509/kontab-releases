import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  useReactTable,
  getCoreRowModel,
  createColumnHelper,
  flexRender
} from '@tanstack/react-table'
import { useApp } from '../context/AppContext'
import { useExchangeRateStore } from '../store/exchangeRate'
import { todayStr, addDays, formatMoney } from '../lib/format'
import type { Account, BillWithItems, Contact, TaxRate } from '../../../shared/types'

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

const columnHelper = createColumnHelper<LineItem>()

// Vendor-bill mirror of InvoiceForm.tsx - same TanStack table item grid, same
// HTG/USD segmented currency control and per-line TCA checkbox (bill-side TCA
// is what DgiDashboard sums as "TCA deductible"), same qb-* dense styling.
// Differs only where AP genuinely differs from AR: vendor_id instead of
// contact_id, bill_date instead of issue_date, expense accounts on the line
// items instead of income accounts, and no terms/PDF export (a bill is
// something you received, not something you send out).
export default function BillForm(): React.JSX.Element {
  const { activeCompany, settings, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)
  const refRate = useExchangeRateStore((s) => s.rate)

  const [vendors, setVendors] = useState<Contact[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [taxRates, setTaxRates] = useState<TaxRate[]>([])
  const [vendorId, setVendorId] = useState('')
  const [billDate, setBillDate] = useState(todayStr())
  const [dueDate, setDueDate] = useState(addDays(todayStr(), 30))
  const [currency, setCurrency] = useState('HTG')
  const [exchangeRate, setExchangeRate] = useState(1)
  const [amountPaid, setAmountPaid] = useState(0)
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState<LineItem[]>([emptyLine()])

  const baseCurrency = settings?.base_currency ?? 'HTG'
  const secondCurrency = settings?.second_currency ?? 'USD'

  useEffect(() => {
    if (!activeCompany) return
    window.api.contacts.list(activeCompany.id, 'vendor').then((c) => setVendors(c as Contact[]))
    window.api.accounts.list(activeCompany.id).then((a) => setAccounts(a as Account[]))
    window.api.taxRates.list(activeCompany.id).then((r) => setTaxRates(r as TaxRate[]))
    if (settings) setCurrency(settings.base_currency)
  }, [activeCompany, settings])

  useEffect(() => {
    if (!activeCompany || !id) return
    window.api.bills.get(activeCompany.id, id).then((b) => {
      const bill = b as BillWithItems | undefined
      if (!bill) return
      setVendorId(bill.vendor_id)
      setBillDate(bill.bill_date)
      setDueDate(bill.due_date ?? '')
      setCurrency(bill.currency)
      setExchangeRate(bill.exchange_rate)
      setAmountPaid(bill.amount_paid)
      setNotes(bill.notes ?? '')
      setItems(
        bill.items.map((it) => ({
          description: it.description,
          quantity: it.quantity,
          unit_price: it.unit_price,
          account_id: it.account_id ?? '',
          tax_rate_id: it.tax_rate_id ?? ''
        }))
      )
    })
  }, [activeCompany, id])

  const defaultTaxRate = useMemo(() => taxRates.find((r) => r.is_default === 1), [taxRates])
  const zeroTaxRate = useMemo(() => taxRates.find((r) => r.rate === 0), [taxRates])

  const updateItem = (idx: number, patch: Partial<LineItem>): void => {
    setItems((list) => list.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  const addLine = (): void => setItems((list) => [...list, emptyLine()])
  const removeLine = (idx: number): void =>
    setItems((list) => (list.length > 1 ? list.filter((_, i) => i !== idx) : list))

  const expenseAccounts = useMemo(() => accounts.filter((a) => a.type === 'expense'), [accounts])
  const taxMap = useMemo(() => new Map(taxRates.map((r) => [r.id, r.rate])), [taxRates])

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'description',
        header: () => t('description'),
        size: 999,
        cell: ({ row }) => (
          <input
            className="qb-input-cell"
            value={row.original.description}
            onChange={(e) => updateItem(row.index, { description: e.target.value })}
            placeholder={t('description')}
          />
        )
      }),
      columnHelper.display({
        id: 'quantity',
        header: () => t('quantity'),
        size: 80,
        cell: ({ row }) => (
          <input
            className="qb-input-cell qb-amount"
            type="number"
            min="0"
            step="0.01"
            value={row.original.quantity}
            onChange={(e) => updateItem(row.index, { quantity: Number(e.target.value) })}
          />
        )
      }),
      columnHelper.display({
        id: 'unit_price',
        header: () => t('unitPrice'),
        size: 110,
        cell: ({ row }) => (
          <input
            className="qb-input-cell qb-amount"
            type="number"
            min="0"
            step="0.01"
            value={row.original.unit_price}
            onChange={(e) => updateItem(row.index, { unit_price: Number(e.target.value) })}
          />
        )
      }),
      columnHelper.display({
        id: 'account',
        header: () => t('accounts'),
        size: 160,
        cell: ({ row }) => (
          <select
            className="qb-input-cell"
            value={row.original.account_id}
            onChange={(e) => updateItem(row.index, { account_id: e.target.value })}
          >
            <option value="">—</option>
            {expenseAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        )
      }),
      columnHelper.display({
        id: 'tca',
        header: () => 'TCA',
        size: 50,
        cell: ({ row }) => {
          const checked = defaultTaxRate ? row.original.tax_rate_id === defaultTaxRate.id : false
          return (
            <div className="flex items-center justify-center h-full">
              <input
                type="checkbox"
                aria-label={t('tcaApplies')}
                checked={checked}
                disabled={!defaultTaxRate}
                onChange={(e) =>
                  updateItem(row.index, {
                    tax_rate_id: e.target.checked
                      ? (defaultTaxRate?.id ?? '')
                      : (zeroTaxRate?.id ?? '')
                  })
                }
              />
            </div>
          )
        }
      }),
      columnHelper.display({
        id: 'amount',
        header: () => t('amount'),
        size: 110,
        cell: ({ row }) => {
          const lineAmount = (row.original.quantity || 0) * (row.original.unit_price || 0)
          return <div className="qb-amount pr-2">{formatMoney(lineAmount, currency)}</div>
        }
      }),
      columnHelper.display({
        id: 'remove',
        header: () => '',
        size: 32,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => removeLine(row.index)}
            className="w-full text-center text-red-500 hover:text-red-700"
            aria-label={t('delete')}
          >
            ✕
          </button>
        )
      })
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expenseAccounts, defaultTaxRate, zeroTaxRate, currency, t]
  )

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel()
  })

  let subtotal = 0
  let taxAmount = 0
  for (const it of items) {
    const lineAmount = (it.quantity || 0) * (it.unit_price || 0)
    subtotal += lineAmount
    if (it.tax_rate_id) taxAmount += lineAmount * ((taxMap.get(it.tax_rate_id) ?? 0) / 100)
  }
  const total = subtotal + taxAmount
  const balanceDue = total - amountPaid

  const buildPayload = (status?: 'draft' | 'open') => ({
    vendor_id: vendorId,
    bill_date: billDate,
    due_date: dueDate || null,
    currency,
    exchange_rate: exchangeRate,
    notes,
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

  const handleSave = async (status: 'draft' | 'open'): Promise<void> => {
    if (!activeCompany || !vendorId || items.every((it) => !it.description.trim())) return
    const payload = buildPayload(status)
    if (isEdit && id) {
      await window.api.bills.update(activeCompany.id, id, payload)
      navigate(`/bills/${id}`)
    } else {
      const bill = (await window.api.bills.create(activeCompany.id, payload)) as { id: string }
      navigate(`/bills/${bill.id}`)
    }
  }

  const selectCurrency = (code: string): void => {
    setCurrency(code)
    setExchangeRate(code === baseCurrency ? 1 : refRate)
  }

  return (
    <div className="max-w-5xl">
      <h1 className="text-lg font-bold text-ink-900 mb-3">{isEdit ? t('edit') : t('newBill')}</h1>

      <div className="qb-panel">
        <div className="qb-panel-header">
          <span>{isEdit ? t('edit') : t('newBill')}</span>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-4 gap-3">
            <div className="col-span-2">
              <label className="label">{t('vendor')}</label>
              <select className="qb-input w-full" value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
                <option value="">—</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{t('currency')}</label>
              <div className="flex border border-[var(--qb-input-border)] rounded-[var(--qb-radius)] overflow-hidden h-[24px]">
                {[baseCurrency, secondCurrency].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => selectCurrency(code)}
                    className={`flex-1 text-xs font-semibold ${
                      currency === code
                        ? 'bg-brand-600 text-white'
                        : 'bg-white text-ink-700 hover:bg-ink-50'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">{t('exchangeRate')}</label>
              <input
                className="qb-input w-full"
                type="number"
                step="0.0001"
                disabled={currency === baseCurrency}
                value={exchangeRate}
                onChange={(e) => setExchangeRate(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label">{t('billDate')}</label>
              <input
                className="qb-input w-full"
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label">{t('dueDate')}</label>
              <input
                className="qb-input w-full"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label mb-1">{t('items')}</label>
            <div className="overflow-x-auto">
              <table className="qb-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        // size:999 on the description column is a "grow to
                        // fill" sentinel, not a literal pixel width - see the
                        // identical fix/comment in InvoiceForm.tsx, which
                        // this form mirrors.
                        <th
                          key={header.id}
                          style={header.getSize() === 999 ? undefined : { width: header.getSize() }}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map((row) => (
                    <tr key={row.id}>
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="p-0">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" onClick={addLine} className="text-xs text-brand-700 mt-1.5 hover:underline">
              + {t('addItem')}
            </button>
          </div>

          <div className="flex justify-end">
            <table className="text-xs w-64">
              <tbody>
                <tr>
                  <td className="py-0.5 text-ink-600">{t('subtotal')}</td>
                  <td className="py-0.5 qb-amount">{formatMoney(subtotal, currency)}</td>
                </tr>
                <tr>
                  <td className="py-0.5 text-ink-600">TCA</td>
                  <td className="py-0.5 qb-amount">{formatMoney(taxAmount, currency)}</td>
                </tr>
                <tr className="border-t border-ink-300">
                  <td className="py-1 font-bold text-ink-900">{t('total')}</td>
                  <td className="py-1 qb-amount font-bold">{formatMoney(total, currency)}</td>
                </tr>
                {isEdit && (
                  <>
                    <tr>
                      <td className="py-0.5 text-ink-600">{t('amountPaid')}</td>
                      <td className="py-0.5 qb-amount">{formatMoney(amountPaid, currency)}</td>
                    </tr>
                    <tr className="border-t border-ink-300">
                      <td className="py-1 font-bold text-ink-900">{t('balanceDue')}</td>
                      <td className={`py-1 qb-amount font-bold ${balanceDue > 0 ? 'negative' : ''}`}>
                        {formatMoney(balanceDue, currency)}
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div>
            <label className="label">{t('notes')}</label>
            <textarea
              className="qb-input w-full"
              style={{ height: 'auto' }}
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => navigate(-1)} className="qb-btn-secondary flex-1">
              {t('cancel')}
            </button>
            <button type="button" onClick={() => handleSave('draft')} className="qb-btn-secondary flex-1">
              {t('saveDraft')}
            </button>
            <button type="button" onClick={() => handleSave('open')} className="qb-btn-primary flex-1">
              {t('save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
