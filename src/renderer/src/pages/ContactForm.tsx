import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import type { Contact, ContactKind } from '../../../shared/types'

export default function ContactForm(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState({
    kind: 'customer' as ContactKind,
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: '',
    tax_id: '',
    notes: ''
  })

  useEffect(() => {
    if (!activeCompany || !id) return
    window.api.contacts.get(activeCompany.id, id).then((c) => {
      const contact = c as Contact | undefined
      if (contact) {
        setForm({
          kind: contact.kind,
          name: contact.name,
          email: contact.email ?? '',
          phone: contact.phone ?? '',
          address: contact.address ?? '',
          city: contact.city ?? '',
          country: contact.country ?? '',
          tax_id: contact.tax_id ?? '',
          notes: contact.notes ?? ''
        })
      }
    })
  }, [activeCompany, id])

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!activeCompany) return
    if (isEdit && id) {
      await window.api.contacts.update(activeCompany.id, id, form)
    } else {
      await window.api.contacts.create(activeCompany.id, form)
    }
    navigate('/contacts')
  }

  const set = (key: string, value: string): void => setForm((f) => ({ ...f, [key]: value }))

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-ink-900 mb-6">
        {isEdit ? t('edit') : t('newContact')}
      </h1>
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="label">{t('kind')}</label>
          <select className="input" value={form.kind} onChange={(e) => set('kind', e.target.value)}>
            <option value="customer">{t('customer')}</option>
            <option value="vendor">{t('vendor')}</option>
            <option value="both">{t('both')}</option>
          </select>
        </div>
        <div>
          <label className="label">{t('name')}</label>
          <input
            className="input"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">{t('email')}</label>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
            />
          </div>
          <div>
            <label className="label">{t('phone')}</label>
            <input className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">{t('address')}</label>
          <input className="input" value={form.address} onChange={(e) => set('address', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">{t('city')}</label>
            <input className="input" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </div>
          <div>
            <label className="label">{t('taxId')}</label>
            <input className="input" value={form.tax_id} onChange={(e) => set('tax_id', e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">{t('notes')}</label>
          <textarea
            className="input"
            rows={3}
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
          />
        </div>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary flex-1">
            {t('cancel')}
          </button>
          <button type="submit" className="btn-primary flex-1">
            {t('save')}
          </button>
        </div>
      </form>
    </div>
  )
}
