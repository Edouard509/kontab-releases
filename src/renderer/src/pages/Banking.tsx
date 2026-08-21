import React, { useEffect, useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatMoney } from '../lib/format'
import type { Account, AccountRegister } from '../../../shared/types'

// Cash/bank-type accounts a register makes sense for - not every asset
// account (inventory, fixed assets) is a "bank" someone reconciles.
const BANK_SUBTYPES = new Set(['cash', 'bank_htg', 'bank_usd', 'moncash_clearing', 'natcash_clearing'])

export default function Banking(): React.JSX.Element {
  const { activeCompany, t } = useApp()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [accountId, setAccountId] = useState('')
  const [register, setRegister] = useState<AccountRegister | null>(null)

  useEffect(() => {
    if (!activeCompany) return
    window.api.accounts.list(activeCompany.id).then((list) => {
      const all = list as Account[]
      setAccounts(all)
      const bankAccounts = all.filter((a) => a.subtype && BANK_SUBTYPES.has(a.subtype))
      if (bankAccounts.length && !accountId) setAccountId(bankAccounts[0].id)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCompany])

  useEffect(() => {
    if (!activeCompany || !accountId) return
    window.api.reports.accountRegister(activeCompany.id, accountId).then((r) => setRegister(r as AccountRegister))
  }, [activeCompany, accountId])

  const bankAccounts = useMemo(() => accounts.filter((a) => a.subtype && BANK_SUBTYPES.has(a.subtype)), [accounts])
  const currency = register?.account.subtype === 'bank_usd' ? 'USD' : 'HTG'

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-ink-900">{t('banking')}</h1>
        <div className="flex items-center gap-2">
          <label className="label mb-0">{t('selectAccount')}</label>
          <select className="qb-input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {bankAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} · {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {register && (
        <>
          <div className="flex justify-end mb-2">
            <div className="text-sm text-ink-600">
              {t('balance')}: <span className="font-bold text-ink-900">{formatMoney(register.balance, currency)}</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="qb-table w-full">
              <thead>
                <tr>
                  <th className="text-left">{t('date')}</th>
                  <th className="text-left">{t('memo')}</th>
                  <th className="text-left">{t('contact')}</th>
                  <th className="text-right">{t('debit')}</th>
                  <th className="text-right">{t('credit')}</th>
                  <th className="text-right">{t('runningBalance')}</th>
                </tr>
              </thead>
              <tbody>
                {register.rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-ink-400">
                      {t('noData')}
                    </td>
                  </tr>
                )}
                {register.rows.map((r, idx) => (
                  <tr key={idx}>
                    <td className="text-ink-500">{r.entry_date}</td>
                    <td>{r.entry_memo ?? r.source_type}</td>
                    <td className="text-ink-500">{r.contact_name ?? ''}</td>
                    <td className="qb-amount">{r.debit ? formatMoney(r.debit, r.currency) : ''}</td>
                    <td className="qb-amount">{r.credit ? formatMoney(r.credit, r.currency) : ''}</td>
                    <td className="qb-amount font-semibold">{formatMoney(r.runningBalance, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
