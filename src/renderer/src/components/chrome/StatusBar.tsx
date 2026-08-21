import React from 'react'
import { useApp } from '../../context/AppContext'
import { useExchangeRateStore } from '../../store/exchangeRate'

/**
 * Bottom status bar — company name, base/second currency + today's
 * reference rate, and a clock. Purely informational chrome, no actions.
 */
export default function StatusBar(): React.JSX.Element {
  const { activeCompany, settings, t } = useApp()
  const rate = useExchangeRateStore((s) => s.rate)
  const [now, setNow] = React.useState(() => new Date())

  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  const base = settings?.base_currency ?? 'HTG'
  const second = settings?.second_currency ?? 'USD'

  return (
    <div className="qb-statusbar">
      <div className="flex items-center gap-4">
        <span>{activeCompany?.name ?? '—'}</span>
        <span aria-hidden="true">|</span>
        <span>
          1 {second} = {rate.toLocaleString('fr-FR', { maximumFractionDigits: 4 })} {base}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span>{t('appName')} v1.0</span>
        <span>{now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
    </div>
  )
}
