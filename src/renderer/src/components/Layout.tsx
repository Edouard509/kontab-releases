import React from 'react'
import { NavLink } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import MenuBar from './chrome/MenuBar'
import ToolBar from './chrome/ToolBar'
import StatusBar from './chrome/StatusBar'

const navItems = [
  { to: '/', key: 'dashboard', icon: '📊' },
  { to: '/invoices', key: 'invoices', icon: '🧾' },
  { to: '/bills', key: 'bills', icon: '📑' },
  { to: '/contacts', key: 'contacts', icon: '👥' },
  { to: '/expenses', key: 'expenses', icon: '💸' },
  { to: '/dgi', key: 'dgiTax', icon: '🏛️' },
  { to: '/reports', key: 'reports', icon: '📈' },
  { to: '/banking', key: 'banking', icon: '🏦' },
  { to: '/accounts', key: 'accounts', icon: '📚' },
  { to: '/settings', key: 'settings', icon: '⚙️' }
]

export default function Layout({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { t, activeCompany, settings, clearActiveCompany } = useApp()

  return (
    <div className="h-full flex flex-col">
      <MenuBar />
      <ToolBar />
      <div className="flex-1 flex min-h-0">
        <aside className="w-60 bg-ink-950 text-white flex flex-col shrink-0">
          <div className="px-5 py-5 border-b border-white/10">
            <div className="text-xl font-bold text-brand-400">{t('appName')}</div>
            <div className="text-xs text-ink-300 mt-0.5 truncate">
              {settings?.company_name || activeCompany?.name}
            </div>
          </div>
          <nav className="flex-1 py-3 px-2 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-700 text-white'
                      : 'text-ink-200 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <span>{item.icon}</span>
                <span>{t(item.key)}</span>
              </NavLink>
            ))}
          </nav>
          <div className="px-2 pb-4">
            <button
              onClick={clearActiveCompany}
              className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-ink-300 hover:bg-white/5"
            >
              {t('switchCompany')} →
            </button>
          </div>
        </aside>
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto p-8">{children}</div>
        </main>
      </div>
      <StatusBar />
    </div>
  )
}
