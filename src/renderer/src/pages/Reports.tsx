import React, { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatMoney, todayStr } from '../lib/format'
import type { ARAgingRow, BalanceSheet, JournalEntryRow, ProfitAndLoss, TrialBalance } from '../../../shared/types'

type Tab = 'pnl' | 'balance' | 'aging' | 'journal' | 'trial'

export default function Reports(): React.JSX.Element {
  const { activeCompany, settings, t } = useApp()
  const [tab, setTab] = useState<Tab>('pnl')
  const currency = settings?.base_currency || 'HTG'

  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .slice(0, 10)
  const [periodStart, setPeriodStart] = useState(monthStart)
  const [periodEnd, setPeriodEnd] = useState(todayStr())
  const [asOf, setAsOf] = useState(todayStr())

  const [pnl, setPnl] = useState<ProfitAndLoss | null>(null)
  const [balance, setBalance] = useState<BalanceSheet | null>(null)
  const [aging, setAging] = useState<ARAgingRow[]>([])
  const [journal, setJournal] = useState<JournalEntryRow[]>([])
  const [trial, setTrial] = useState<TrialBalance | null>(null)

  const loadPnl = async (): Promise<void> => {
    if (!activeCompany) return
    const r = (await window.api.reports.profitAndLoss(activeCompany.id, periodStart, periodEnd)) as ProfitAndLoss
    setPnl(r)
  }
  const loadBalance = async (): Promise<void> => {
    if (!activeCompany) return
    const r = (await window.api.reports.balanceSheet(activeCompany.id, asOf)) as BalanceSheet
    setBalance(r)
  }
  const loadAging = async (): Promise<void> => {
    if (!activeCompany) return
    const r = (await window.api.reports.arAging(activeCompany.id)) as ARAgingRow[]
    setAging(r)
  }
  const loadJournal = async (): Promise<void> => {
    if (!activeCompany) return
    const r = (await window.api.reports.journal(activeCompany.id, periodStart, periodEnd)) as JournalEntryRow[]
    setJournal(r)
  }
  const loadTrial = async (): Promise<void> => {
    if (!activeCompany) return
    const r = (await window.api.reports.trialBalance(activeCompany.id, asOf)) as TrialBalance
    setTrial(r)
  }

  useEffect(() => {
    if (tab === 'pnl') loadPnl()
    if (tab === 'balance') loadBalance()
    if (tab === 'aging') loadAging()
    if (tab === 'journal') loadJournal()
    if (tab === 'trial') loadTrial()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, activeCompany])

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900 mb-6">{t('reports')}</h1>

      <div className="flex gap-2 mb-5">
        {(['pnl', 'balance', 'aging', 'journal', 'trial'] as Tab[]).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === key ? 'bg-brand-700 text-white' : 'bg-white border border-ink-200 text-ink-600'
            }`}
          >
            {key === 'pnl'
              ? t('profitAndLoss')
              : key === 'balance'
                ? t('balanceSheet')
                : key === 'aging'
                  ? t('arAging')
                  : key === 'journal'
                    ? t('journal')
                    : t('trialBalance')}
          </button>
        ))}
      </div>

      {tab === 'pnl' && (
        <div>
          <div className="flex items-end gap-3 mb-4">
            <div>
              <label className="label">{t('from')}</label>
              <input className="input" type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
            </div>
            <div>
              <label className="label">{t('to')}</label>
              <input className="input" type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
            </div>
            <button onClick={loadPnl} className="btn-primary">
              {t('generate')}
            </button>
          </div>
          {pnl && (
            <div className="card p-6">
              <h3 className="font-semibold text-ink-800 mb-2">{t('income')}</h3>
              <table className="w-full text-sm mb-4">
                <tbody>
                  {pnl.income.map((r) => (
                    <tr key={r.account.id} className="border-t border-ink-50">
                      <td className="py-1.5">{r.account.name}</td>
                      <td className="py-1.5 text-right">{formatMoney(r.total, currency)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-ink-200 font-semibold">
                    <td className="py-1.5">{t('total')}</td>
                    <td className="py-1.5 text-right">{formatMoney(pnl.totalIncome, currency)}</td>
                  </tr>
                </tbody>
              </table>
              <h3 className="font-semibold text-ink-800 mb-2">{t('expenses')}</h3>
              <table className="w-full text-sm mb-4">
                <tbody>
                  {pnl.expense.map((r) => (
                    <tr key={r.account.id} className="border-t border-ink-50">
                      <td className="py-1.5">{r.account.name}</td>
                      <td className="py-1.5 text-right">{formatMoney(r.total, currency)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-ink-200 font-semibold">
                    <td className="py-1.5">{t('total')}</td>
                    <td className="py-1.5 text-right">{formatMoney(pnl.totalExpense, currency)}</td>
                  </tr>
                </tbody>
              </table>
              <div className="flex justify-between text-lg font-bold text-brand-700 border-t border-ink-200 pt-3">
                <span>{t('netIncome')}</span>
                <span>{formatMoney(pnl.netIncome, currency)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'balance' && (
        <div>
          <div className="flex items-end gap-3 mb-4">
            <div>
              <label className="label">{t('asOf')}</label>
              <input className="input" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
            </div>
            <button onClick={loadBalance} className="btn-primary">
              {t('generate')}
            </button>
          </div>
          {balance && (
            <div className="card p-6 space-y-6">
              <div>
                <h3 className="font-semibold text-ink-800 mb-2">{t('assets')}</h3>
                <table className="w-full text-sm">
                  <tbody>
                    {balance.assets.map((r) => (
                      <tr key={r.account.id} className="border-t border-ink-50">
                        <td className="py-1.5">{r.account.name}</td>
                        <td className="py-1.5 text-right">{formatMoney(r.total, currency)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-ink-200 font-semibold">
                      <td className="py-1.5">{t('total')}</td>
                      <td className="py-1.5 text-right">{formatMoney(balance.totalAssets, currency)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="font-semibold text-ink-800 mb-2">{t('liabilities')}</h3>
                <table className="w-full text-sm">
                  <tbody>
                    {balance.liabilities.map((r) => (
                      <tr key={r.account.id} className="border-t border-ink-50">
                        <td className="py-1.5">{r.account.name}</td>
                        <td className="py-1.5 text-right">{formatMoney(r.total, currency)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-ink-200 font-semibold">
                      <td className="py-1.5">{t('total')}</td>
                      <td className="py-1.5 text-right">{formatMoney(balance.totalLiabilities, currency)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="font-semibold text-ink-800 mb-2">{t('equity')}</h3>
                <table className="w-full text-sm">
                  <tbody>
                    {balance.equity.map((r) => (
                      <tr key={r.account.id} className="border-t border-ink-50">
                        <td className="py-1.5">{r.account.name}</td>
                        <td className="py-1.5 text-right">{formatMoney(r.total, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <p className="text-xs text-ink-400 mt-4">{t('warningNotDoubleEntry')}</p>
        </div>
      )}

      {tab === 'aging' && (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">{t('contact')}</th>
                <th className="text-right px-4 py-3">{t('current')}</th>
                <th className="text-right px-4 py-3">{t('days30')}</th>
                <th className="text-right px-4 py-3">{t('days60')}</th>
                <th className="text-right px-4 py-3">{t('days90plus')}</th>
                <th className="text-right px-4 py-3">{t('total')}</th>
              </tr>
            </thead>
            <tbody>
              {aging.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-ink-400">
                    {t('noData')}
                  </td>
                </tr>
              )}
              {aging.map((row) => (
                <tr key={row.contact.id} className="border-t border-ink-100">
                  <td className="px-4 py-3 font-medium">{row.contact.name}</td>
                  <td className="px-4 py-3 text-right">{formatMoney(row.current, currency)}</td>
                  <td className="px-4 py-3 text-right">{formatMoney(row.days30, currency)}</td>
                  <td className="px-4 py-3 text-right">{formatMoney(row.days60, currency)}</td>
                  <td className="px-4 py-3 text-right text-red-600">{formatMoney(row.days90plus, currency)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatMoney(row.total, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'journal' && (
        <div>
          <div className="flex items-end gap-3 mb-4">
            <div>
              <label className="label">{t('from')}</label>
              <input className="input" type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
            </div>
            <div>
              <label className="label">{t('to')}</label>
              <input className="input" type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
            </div>
            <button onClick={loadJournal} className="btn-primary">
              {t('generate')}
            </button>
          </div>

          {journal.length === 0 && (
            <div className="card p-8 text-center text-ink-400">{t('noData')}</div>
          )}

          <div className="space-y-3">
            {journal.map((entry) => (
              <div key={entry.id} className="card overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-ink-50 text-sm">
                  <span className="font-medium text-ink-800">{entry.memo ?? entry.source_type}</span>
                  <span className="text-ink-500">{entry.entry_date}</span>
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    {entry.lines.map((l) => (
                      <tr key={l.id} className="border-t border-ink-50">
                        <td className="px-4 py-1.5">{l.account_code} · {l.account_name}</td>
                        <td className="px-4 py-1.5 text-ink-500">{l.contact_name ?? ''}</td>
                        <td className="px-4 py-1.5 text-right">{l.debit ? formatMoney(l.debit, l.currency) : ''}</td>
                        <td className="px-4 py-1.5 text-right">{l.credit ? formatMoney(l.credit, l.currency) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'trial' && (
        <div>
          <div className="flex items-end gap-3 mb-4">
            <div>
              <label className="label">{t('asOf')}</label>
              <input className="input" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
            </div>
            <button onClick={loadTrial} className="btn-primary">
              {t('generate')}
            </button>
          </div>
          {trial && (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-ink-50 text-ink-500 text-xs uppercase">
                  <tr>
                    <th className="text-left px-4 py-3">{t('account')}</th>
                    <th className="text-right px-4 py-3">{t('debit')}</th>
                    <th className="text-right px-4 py-3">{t('credit')}</th>
                  </tr>
                </thead>
                <tbody>
                  {trial.rows.length === 0 && (
                    <tr>
                      <td colSpan={3} className="text-center py-8 text-ink-400">
                        {t('noData')}
                      </td>
                    </tr>
                  )}
                  {trial.rows.map((r) => (
                    <tr key={r.account.id} className="border-t border-ink-50">
                      <td className="px-4 py-2">{r.account.code} · {r.account.name}</td>
                      <td className="px-4 py-2 text-right">{r.debit ? formatMoney(r.debit, currency) : ''}</td>
                      <td className="px-4 py-2 text-right">{r.credit ? formatMoney(r.credit, currency) : ''}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-ink-200 font-semibold">
                    <td className="px-4 py-2">{t('total')}</td>
                    <td className="px-4 py-2 text-right">{formatMoney(trial.totalDebit, currency)}</td>
                    <td className="px-4 py-2 text-right">{formatMoney(trial.totalCredit, currency)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
