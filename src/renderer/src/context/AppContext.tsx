import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { CompanySettings, CompanyMeta } from '../../../shared/types'
import { t as translate, Lang } from '../i18n/translations'
import { useExchangeRateStore } from '../store/exchangeRate'

interface AppContextValue {
  companies: CompanyMeta[]
  activeCompany: CompanyMeta | null
  settings: CompanySettings | null
  loading: boolean
  refreshCompanies: () => Promise<void>
  refreshSettings: () => Promise<void>
  selectCompany: (id: string) => Promise<void>
  clearActiveCompany: () => void
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: string) => string
  currencySymbol: (code: string) => string
}

const AppContext = createContext<AppContextValue | undefined>(undefined)

export function AppProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [companies, setCompanies] = useState<CompanyMeta[]>([])
  const [activeCompanyId, setActiveCompanyId] = useState<string | null>(null)
  const [settings, setSettings] = useState<CompanySettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [lang, setLangState] = useState<Lang>('ht')

  const refreshCompanies = useCallback(async () => {
    const list = (await window.api.companies.list()) as CompanyMeta[]
    setCompanies(list)
  }, [])

  const refreshSettings = useCallback(async () => {
    if (!activeCompanyId) {
      setSettings(null)
      return
    }
    const s = (await window.api.settings.get(activeCompanyId)) as CompanySettings
    setSettings(s)
    if (s.language) setLangState(s.language as Lang)
    const rate = Number(s.exchange_rate)
    if (rate > 0) useExchangeRateStore.getState().setRate(rate)
  }, [activeCompanyId])

  const selectCompany = useCallback(async (id: string) => {
    await window.api.companies.setActive(id)
    setActiveCompanyId(id)
  }, [])

  const clearActiveCompany = useCallback(() => {
    setActiveCompanyId(null)
  }, [])

  useEffect(() => {
    ;(async () => {
      setLoading(true)
      const list = (await window.api.companies.list()) as CompanyMeta[]
      setCompanies(list)
      const lastId = (await window.api.companies.lastOpened()) as string | undefined
      if (lastId && list.find((c) => c.id === lastId)) {
        setActiveCompanyId(lastId)
      }
      setLoading(false)
    })()
  }, [])

  useEffect(() => {
    refreshSettings()
  }, [activeCompanyId, refreshSettings])

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeCompanyId) ?? null,
    [companies, activeCompanyId]
  )

  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l)
      if (activeCompanyId) {
        window.api.settings.update(activeCompanyId, { language: l })
      }
    },
    [activeCompanyId]
  )

  const t = useCallback((key: string) => translate(lang, key), [lang])

  const currencySymbol = useCallback((code: string) => {
    switch (code) {
      case 'USD':
        return '$'
      case 'HTG':
        return 'G'
      case 'DOP':
        return 'RD$'
      case 'CAD':
        return 'CA$'
      case 'MXN':
        return 'MX$'
      case 'BRL':
        return 'R$'
      default:
        return code
    }
  }, [])

  const value: AppContextValue = {
    companies,
    activeCompany,
    settings,
    loading,
    refreshCompanies,
    refreshSettings,
    selectCompany,
    clearActiveCompany,
    lang,
    setLang,
    t,
    currencySymbol
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
