import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

interface MenuAction {
  label: string
  onSelect: () => void
  disabled?: boolean
}

interface MenuDef {
  key: string
  label: string
  items: MenuAction[]
}

/**
 * Classic top menu bar (File / Edit / Customers / Vendors / Employees /
 * Banking / Reports / DGI Tax / Settings), QuickBooks Desktop-style —
 * click a top-level label to drop a plain list, click elsewhere to close.
 * Deliberately not a full app-wide command system (no keyboard mnemonics,
 * no nested submenus) — this wires the labels the spec asked for to real
 * navigation/actions; deeper menu behavior can grow later without changing
 * this component's shape.
 */
export default function MenuBar(): React.JSX.Element {
  const { t, clearActiveCompany } = useApp()
  const navigate = useNavigate()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent): void => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpenKey(null)
    }
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpenKey(null)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const go = (path: string) => (): void => {
    navigate(path)
    setOpenKey(null)
  }

  const menus: MenuDef[] = [
    {
      key: 'file',
      label: t('file'),
      items: [
        { label: t('newInvoice'), onSelect: go('/invoices/new') },
        { label: t('newBill'), onSelect: go('/bills/new') },
        { label: t('newExpense'), onSelect: go('/expenses/new') },
        { label: t('switchCompany'), onSelect: () => { clearActiveCompany(); setOpenKey(null) } }
      ]
    },
    {
      key: 'edit',
      label: t('edit'),
      items: [{ label: t('settings'), onSelect: go('/settings') }]
    },
    {
      key: 'customers',
      label: t('customers'),
      items: [
        { label: t('invoices'), onSelect: go('/invoices') },
        { label: t('newInvoice'), onSelect: go('/invoices/new') },
        { label: t('customers'), onSelect: go('/contacts') }
      ]
    },
    {
      key: 'vendors',
      label: t('vendors'),
      items: [
        { label: t('bills'), onSelect: go('/bills') },
        { label: t('newBill'), onSelect: go('/bills/new') },
        { label: t('expenses'), onSelect: go('/expenses') },
        { label: t('vendors'), onSelect: go('/contacts') }
      ]
    },
    {
      key: 'employees',
      label: t('employees'),
      items: [
        { label: t('employees'), onSelect: go('/payroll/employees') },
        { label: t('newEmployee'), onSelect: go('/payroll/employees/new') },
        { label: t('payrollRuns'), onSelect: go('/payroll/runs') },
        { label: t('newPayrollRun'), onSelect: go('/payroll/runs/new') }
      ]
    },
    {
      key: 'banking',
      label: t('banking'),
      items: [
        { label: t('banking'), onSelect: go('/banking') },
        { label: t('mobilePayments'), onSelect: go('/mobile-payments') },
        { label: t('chartOfAccounts'), onSelect: go('/accounts') }
      ]
    },
    {
      key: 'reports',
      label: t('reports'),
      items: [{ label: t('reports'), onSelect: go('/reports') }]
    },
    {
      key: 'dgiTax',
      label: t('dgiTax'),
      items: [{ label: t('dgiDeclaration'), onSelect: go('/dgi') }]
    },
    {
      key: 'settings',
      label: t('settings'),
      items: [{ label: t('settings'), onSelect: go('/settings') }]
    }
  ]

  return (
    <div ref={rootRef} className="qb-menubar">
      {menus.map((menu) => (
        <div key={menu.key} className="relative">
          <div
            className="qb-menubar-item"
            role="button"
            tabIndex={0}
            aria-expanded={openKey === menu.key}
            onClick={() => setOpenKey((k) => (k === menu.key ? null : menu.key))}
          >
            {menu.label}
          </div>
          {openKey === menu.key && (
            <div className="qb-panel absolute left-0 top-full z-20 min-w-[180px] py-1 shadow-lg">
              {menu.items.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={item.disabled}
                  onClick={item.onSelect}
                  className="block w-full text-left px-3 py-1.5 text-xs text-ink-900 hover:bg-brand-50 disabled:text-ink-300 disabled:hover:bg-transparent"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
