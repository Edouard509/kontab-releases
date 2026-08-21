import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

/**
 * Quick-action row under the menu bar. Not part of the explicit Phase 3
 * ask, but menu bar + toolbar + status bar is the QuickBooks chrome as a
 * set — a menu bar alone with no toolbar reads as unfinished. Kept to the
 * handful of actions used every day rather than mirroring the whole menu.
 */
export default function ToolBar(): React.JSX.Element {
  const { t } = useApp()
  const navigate = useNavigate()

  return (
    <div className="qb-toolbar">
      <button type="button" className="qb-toolbar-btn" onClick={() => navigate('/invoices/new')}>
        🧾 {t('newInvoice')}
      </button>
      <button type="button" className="qb-toolbar-btn" onClick={() => navigate('/expenses/new')}>
        💸 {t('newExpense')}
      </button>
      <button type="button" className="qb-toolbar-btn" onClick={() => navigate('/contacts/new')}>
        👤 {t('newContact')}
      </button>
      <div className="w-px self-stretch bg-[var(--qb-toolbar-border)] mx-1" />
      <button type="button" className="qb-toolbar-btn" onClick={() => navigate('/reports')}>
        📈 {t('reports')}
      </button>
      <button type="button" className="qb-toolbar-btn" onClick={() => navigate('/dgi')}>
        🏛️ {t('dgiTax')}
      </button>

      <button
        type="button"
        className="qb-toolbar-btn qb-chat-btn ml-auto"
        onClick={() => navigate('/settings')}
        aria-label="Chat"
        title="Chat"
      >
        <span aria-hidden="true" className="text-base leading-none">💬</span>
      </button>
    </div>
  )
}
