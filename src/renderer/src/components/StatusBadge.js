import { jsx as _jsx } from "react/jsx-runtime";
import { useApp } from '../context/AppContext';
const COLORS = {
    draft: 'bg-ink-100 text-ink-600',
    sent: 'bg-blue-100 text-blue-700',
    partial: 'bg-amber-100 text-amber-700',
    paid: 'bg-brand-100 text-brand-700',
    overdue: 'bg-red-100 text-red-700',
    void: 'bg-ink-100 text-ink-400',
    unpaid: 'bg-amber-100 text-amber-700'
};
export default function StatusBadge({ status }) {
    const { t } = useApp();
    return _jsx("span", { className: `badge ${COLORS[status] ?? 'bg-ink-100 text-ink-600'}`, children: t(status) });
}
