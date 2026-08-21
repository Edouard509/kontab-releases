import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import type { Contact } from '../../../shared/types'

export default function Contacts(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [filter, setFilter] = useState('')

  const load = async (): Promise<void> => {
    if (!activeCompany) return
    const list = (await window.api.contacts.list(activeCompany.id)) as Contact[]
    setContacts(list)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  const filtered = contacts.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()))

  const handleArchive = async (id: string): Promise<void> => {
    if (!activeCompany) return
    if (!confirm(t('confirmDelete'))) return
    await window.api.contacts.archive(activeCompany.id, id)
    load()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-ink-900">{t('contacts')}</h1>
        <Link to="/contacts/new" className="btn-primary">
          + {t('newContact')}
        </Link>
      </div>

      <input
        className="input mb-4 max-w-xs"
        placeholder={t('searchPlaceholder')}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">{t('name')}</th>
              <th className="text-left px-4 py-3">{t('kind')}</th>
              <th className="text-left px-4 py-3">{t('email')}</th>
              <th className="text-left px-4 py-3">{t('phone')}</th>
              <th className="text-right px-4 py-3">{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-8 text-ink-400">
                  {t('noData')}
                </td>
              </tr>
            )}
            {filtered.map((c) => (
              <tr key={c.id} className="border-t border-ink-100 hover:bg-ink-50">
                <td className="px-4 py-3 font-medium text-ink-800">{c.name}</td>
                <td className="px-4 py-3 text-ink-500">{t(c.kind)}</td>
                <td className="px-4 py-3 text-ink-500">{c.email}</td>
                <td className="px-4 py-3 text-ink-500">{c.phone}</td>
                <td className="px-4 py-3 text-right space-x-3">
                  <Link to={`/contacts/${c.id}/edit`} className="text-brand-600 hover:underline">
                    {t('edit')}
                  </Link>
                  <button onClick={() => handleArchive(c.id)} className="text-red-500 hover:underline">
                    {t('archive')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
