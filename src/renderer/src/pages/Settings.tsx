import React, { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import type { Lang } from '../i18n/translations'

export default function Settings(): React.JSX.Element {
  const { activeCompany, settings, refreshSettings, t, lang, setLang } = useApp()
  const [form, setForm] = useState({
    company_name: '',
    company_address: '',
    company_phone: '',
    company_email: '',
    company_tax_id: '',
    base_currency: 'HTG',
    second_currency: 'USD',
    exchange_rate: '132',
    invoice_prefix: 'FAK',
    moncash_client_id: '',
    moncash_client_secret: '',
    natcash_client_id: '',
    natcash_client_secret: ''
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (settings) {
      setForm((f) => ({
        ...f,
        company_name: settings.company_name ?? activeCompany?.name ?? '',
        company_address: settings.company_address ?? '',
        company_phone: settings.company_phone ?? '',
        company_email: settings.company_email ?? '',
        company_tax_id: settings.company_tax_id ?? '',
        base_currency: settings.base_currency ?? 'HTG',
        second_currency: settings.second_currency ?? 'USD',
        exchange_rate: settings.exchange_rate ?? '132',
        invoice_prefix: settings.invoice_prefix ?? 'FAK',
        moncash_client_id: settings.moncash_client_id ?? '',
        moncash_client_secret: settings.moncash_client_secret ?? '',
        natcash_client_id: settings.natcash_client_id ?? '',
        natcash_client_secret: settings.natcash_client_secret ?? ''
      }))
    }
  }, [settings, activeCompany])

  const set = (key: string, value: string): void => setForm((f) => ({ ...f, [key]: value }))

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeCompany) return
    await window.api.settings.update(activeCompany.id, form)
    await refreshSettings()
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleLogo = async (): Promise<void> => {
    if (!activeCompany) return
    await window.api.companies.setLogo(activeCompany.id)
  }

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-bold text-ink-900">{t('settings')}</h1>

      <div className="card p-6">
        <h2 className="font-semibold text-ink-800 mb-4">{t('language')}</h2>
        <div className="flex gap-2">
          {(['ht', 'fr', 'en'] as Lang[]).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                lang === l ? 'bg-brand-700 text-white' : 'bg-white border border-ink-200 text-ink-600'
              }`}
            >
              {l === 'ht' ? 'Kreyòl Ayisyen' : l === 'fr' ? 'Français' : 'English'}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSave} className="card p-6 space-y-4">
        <h2 className="font-semibold text-ink-800">{t('companyProfile')}</h2>
        <div>
          <label className="label">{t('companyName')}</label>
          <input
            className="input"
            value={form.company_name}
            onChange={(e) => set('company_name', e.target.value)}
          />
        </div>
        <div>
          <label className="label">{t('address')}</label>
          <input
            className="input"
            value={form.company_address}
            onChange={(e) => set('company_address', e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">{t('phone')}</label>
            <input
              className="input"
              value={form.company_phone}
              onChange={(e) => set('company_phone', e.target.value)}
            />
          </div>
          <div>
            <label className="label">{t('email')}</label>
            <input
              className="input"
              value={form.company_email}
              onChange={(e) => set('company_email', e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label">{t('taxId')}</label>
          <input
            className="input"
            value={form.company_tax_id}
            onChange={(e) => set('company_tax_id', e.target.value)}
          />
        </div>
        <div>
          <button type="button" onClick={handleLogo} className="btn-secondary">
            {t('uploadLogo')}
          </button>
        </div>

        <h2 className="font-semibold text-ink-800 pt-2">{t('currency')}</h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">{t('baseCurrency')}</label>
            <input
              className="input"
              value={form.base_currency}
              onChange={(e) => set('base_currency', e.target.value.toUpperCase())}
              maxLength={3}
            />
          </div>
          <div>
            <label className="label">{t('secondCurrency')}</label>
            <input
              className="input"
              value={form.second_currency}
              onChange={(e) => set('second_currency', e.target.value.toUpperCase())}
              maxLength={3}
            />
          </div>
          <div>
            <label className="label">{t('exchangeRate')}</label>
            <input
              className="input"
              type="number"
              step="0.0001"
              value={form.exchange_rate}
              onChange={(e) => set('exchange_rate', e.target.value)}
            />
          </div>
        </div>

        <h2 className="font-semibold text-ink-800 pt-2">{t('invoices')}</h2>
        <div>
          <label className="label">{t('invoicePrefix')}</label>
          <input
            className="input max-w-[150px]"
            value={form.invoice_prefix}
            onChange={(e) => set('invoice_prefix', e.target.value)}
          />
        </div>

        <h2 className="font-semibold text-ink-800 pt-2">{t('mobilePayments')}</h2>
        <p className="text-xs text-ink-400 -mt-2">{t('mobilePaymentsHelp')}</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">MonCash Client ID</label>
            <input
              className="input"
              value={form.moncash_client_id}
              onChange={(e) => set('moncash_client_id', e.target.value)}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="label">MonCash Client Secret</label>
            <input
              className="input"
              type="password"
              value={form.moncash_client_secret}
              onChange={(e) => set('moncash_client_secret', e.target.value)}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="label">Natcash Client ID</label>
            <input
              className="input"
              value={form.natcash_client_id}
              onChange={(e) => set('natcash_client_id', e.target.value)}
              autoComplete="off"
            />
          </div>
          <div>
            <label className="label">Natcash Client Secret</label>
            <input
              className="input"
              type="password"
              value={form.natcash_client_secret}
              onChange={(e) => set('natcash_client_secret', e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="submit" className="btn-primary">
            {t('save')}
          </button>
          {saved && <span className="text-sm text-brand-600">✓ {t('save')}</span>}
        </div>
      </form>
    </div>
  )
}
