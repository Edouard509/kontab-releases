import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
export default function Dashboard() {
    const { activeCompany, settings, t } = useApp();
    const [data, setData] = useState(null);
    const currency = settings?.base_currency || 'HTG';
    useEffect(() => {
        if (!activeCompany)
            return;
        window.api.reports.dashboard(activeCompany.id).then((d) => setData(d));
    }, [activeCompany]);
    const cards = [
        { key: 'totalReceivable', value: data?.totalReceivable ?? 0, color: 'text-brand-700' },
        { key: 'totalOverdue', value: data?.totalOverdue ?? 0, color: 'text-red-600' },
        { key: 'revenueThisMonth', value: data?.revenueThisMonth ?? 0, color: 'text-ink-800' },
        { key: 'expensesThisMonth', value: data?.expensesThisMonth ?? 0, color: 'text-ink-800' }
    ];
    return (_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900", children: t('dashboard') }), _jsxs(Link, { to: "/invoices/new", className: "btn-primary", children: ["+ ", t('newInvoice')] })] }), _jsx("div", { className: "grid grid-cols-4 gap-4 mb-6", children: cards.map((c) => (_jsxs("div", { className: "card p-5", children: [_jsx("div", { className: "text-xs font-medium text-ink-400 mb-1", children: t(c.key) }), _jsx("div", { className: `text-xl font-bold ${c.color}`, children: formatMoney(c.value, currency) })] }, c.key))) }), _jsxs("div", { className: "card p-5 mb-6", children: [_jsx("div", { className: "text-xs font-medium text-ink-400 mb-1", children: t('cashPosition') }), _jsx("div", { className: "text-2xl font-bold text-ink-900", children: formatMoney(data?.cashPosition ?? 0, currency) })] }), _jsxs("div", { className: "card p-5", children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsx("h2", { className: "font-semibold text-ink-800", children: t('recentInvoices') }), _jsxs(Link, { to: "/invoices", className: "text-sm text-brand-600 hover:underline", children: [t('invoices'), " \u2192"] })] }), !data?.recentInvoices?.length ? (_jsx("div", { className: "text-sm text-ink-400 py-8 text-center", children: t('noData') })) : (_jsx("table", { className: "w-full text-sm", children: _jsx("tbody", { children: data.recentInvoices.map((inv) => (_jsxs("tr", { className: "border-t border-ink-100", children: [_jsx("td", { className: "py-2.5", children: _jsx(Link, { to: `/invoices/${inv.id}`, className: "font-medium text-brand-700 hover:underline", children: inv.number }) }), _jsx("td", { className: "py-2.5 text-ink-500", children: inv.issue_date }), _jsx("td", { className: "py-2.5 text-right font-medium", children: formatMoney(inv.total, inv.currency) }), _jsx("td", { className: "py-2.5 text-right w-28", children: _jsx(StatusBadge, { status: inv.status }) })] }, inv.id))) }) }))] })] }));
}
