import React, { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { formatMoney, todayStr } from '../lib/format'
import type { ARAgingRow, BalanceSheet, ProfitAndLoss } from '../../../shared/types'

type Tab = 'pnl' | 'balance' | 'aging'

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

  useEffect(() => {
    if (tab === 'pnl') loadPnl()
    if (tab === 'balance') loadBalance()
    if (tab === 'aging') loadAging()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, activeCompany])

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900 mb-6">{t('reports')}</h1>

      <div className="flex gap-2 mb-5">
        {(['pnl', 'balance', 'aging'] as Tab[]).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === key ? 'bg-brand-700 text-white' : 'bg-white border border-ink-200 text-ink-600'
            }`}
          >
            {key === 'pnl' ? t('profitAndLoss') : key === 'balance' ? t('balanceSheet') : t('arAging')}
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
    </div>
  )
}
