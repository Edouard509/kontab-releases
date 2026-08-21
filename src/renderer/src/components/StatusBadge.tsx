import React from 'react'
import { useApp } from '../context/AppContext'

const COLORS: Record<string, string> = {
  draft: 'bg-ink-100 text-ink-600',
  sent: 'bg-blue-100 text-blue-700',
  open: 'bg-blue-100 text-blue-700',
  partial: 'bg-amber-100 text-amber-700',
  paid: 'bg-brand-100 text-brand-700',
  overdue: 'bg-red-100 text-red-700',
  void: 'bg-ink-100 text-ink-400',
  unpaid: 'bg-amber-100 text-amber-700',
  finalized: 'bg-blue-100 text-blue-700',
  pending: 'bg-amber-100 text-amber-700',
  completed: 'bg-brand-100 text-brand-700',
  failed: 'bg-red-100 text-red-700',
  expired: 'bg-ink-100 text-ink-400',
  cancelled: 'bg-ink-100 text-ink-400'
}

export default function StatusBadge({ status }: { status: string }): React.JSX.Element {
  const { t } = useApp()
  return <span className={`badge ${COLORS[status] ?? 'bg-ink-100 text-ink-600'}`}>{t(status)}</span>
}
