import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import type { CompanyMeta } from '../../../shared/types'

const COUNTRIES = [
  { code: 'HT', currency: 'HTG', labelKey: 'haiti' },
  { code: 'US', currency: 'USD', labelKey: 'usa' },
  { code: 'CA', currency: 'CAD', labelKey: 'canada' },
  { code: 'MX', currency: 'MXN', labelKey: 'mexico' },
  { code: 'BR', currency: 'BRL', labelKey: 'brazil' },
  { code: 'DO', currency: 'DOP', labelKey: 'dominicanRepublic' },
  { code: 'OTHER', currency: 'USD', labelKey: 'other_country' }
]

export default function CompanyGate(): React.JSX.Element {
  const { companies, refreshCompanies, selectCompany, t, lang } = useApp()
  const [showForm, setShowForm] = useState(companies.length === 0)
  const [name, setName] = useState('')
  const [country, setCountry] = useState('HT')
  const [currency, setCurrency] = useState('HTG')
  const [busy, setBusy] = useState(false)

  const handleCountryChange = (code: string): void => {
    setCountry(code)
    const found = COUNTRIES.find((c) => c.code === code)
    if (found) setCurrency(found.currency)
  }

  const handleCreate = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    const meta = (await window.api.companies.create({ name, country, currency })) as CompanyMeta
    await refreshCompanies()
    await selectCompany(meta.id)
    setBusy(false)
  }

  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-brand-950 via-ink-950 to-ink-900 p-8">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <div className="text-4xl font-bold text-white mb-2">Kontab</div>
          <div className="text-brand-300 text-sm">
            {lang === 'ht'
              ? 'Kontabilite ak fakti pou biznis ou an Ayiti'
              : lang === 'fr'
                ? 'Comptabilité et facturation pour votre entreprise'
                : 'Accounting and invoicing for your business'}
          </div>
        </div>

        <div className="card p-6">
          {!showForm && companies.length > 0 && (
            <>
              <h2 className="text-sm font-semibold text-ink-700 mb-3">{t('selectCompany')}</h2>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {companies.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => selectCompany(c.id)}
                    className="w-full text-left px-4 py-3 rounded-lg border border-ink-100 hover:border-brand-400 hover:bg-brand-50 transition-colors flex items-center justify-between"
                  >
                    <div>
                      <div className="font-medium text-ink-800">{c.name}</div>
                      <div className="text-xs text-ink-400">
                        {c.country} · {c.currency}
                      </div>
                    </div>
                    <span className="text-brand-600">→</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowForm(true)}
                className="btn-secondary w-full mt-4"
              >
                + {t('newCompany')}
              </button>
            </>
          )}

          {showForm && (
            <form onSubmit={handleCreate}>
              <h2 className="text-sm font-semibold text-ink-700 mb-4">{t('createCompany')}</h2>
              <div className="space-y-4">
                <div>
                  <label className="label">{t('companyName')}</label>
                  <input
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Boutik Marie SA"
                    required
                    autoFocus
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">{t('country')}</label>
                    <select
                      className="input"
                      value={country}
                      onChange={(e) => handleCountryChange(e.target.value)}
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {t(c.labelKey)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">{t('currency')}</label>
                    <input
                      className="input"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                      maxLength={3}
                    />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                {companies.length > 0 && (
                  <button
                    type="button"
                    className="btn-secondary flex-1"
                    onClick={() => setShowForm(false)}
                  >
                    {t('cancel')}
                  </button>
                )}
                <button type="submit" className="btn-primary flex-1" disabled={busy}>
                  {t('createCompany')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
