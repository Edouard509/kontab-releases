import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
export default function Invoices() {
    const { activeCompany, t } = useApp();
    const [invoices, setInvoices] = useState([]);
    const [statusFilter, setStatusFilter] = useState('all');
    const load = async () => {
        if (!activeCompany)
            return;
        const list = (await window.api.invoices.list(activeCompany.id));
        setInvoices(list);
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCompany]);
    const filtered = invoices.filter((i) => statusFilter === 'all' || i.status === statusFilter);
    return (_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900", children: t('invoices') }), _jsxs(Link, { to: "/invoices/new", className: "btn-primary", children: ["+ ", t('newInvoice')] })] }), _jsx("div", { className: "flex gap-2 mb-4", children: ['all', 'draft', 'sent', 'partial', 'paid', 'overdue'].map((s) => (_jsx("button", { onClick: () => setStatusFilter(s), className: `px-3 py-1.5 rounded-lg text-xs font-medium ${statusFilter === s ? 'bg-brand-700 text-white' : 'bg-white border border-ink-200 text-ink-600'}`, children: t(s) }, s))) }), _jsx("div", { className: "card overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-ink-50 text-ink-500 text-xs uppercase", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left px-4 py-3", children: t('number') }), _jsx("th", { className: "text-left px-4 py-3", children: t('customer') }), _jsx("th", { className: "text-left px-4 py-3", children: t('issueDate') }), _jsx("th", { className: "text-left px-4 py-3", children: t('dueDate') }), _jsx("th", { className: "text-right px-4 py-3", children: t('total') }), _jsx("th", { className: "text-right px-4 py-3", children: t('balanceDue') }), _jsx("th", { className: "text-right px-4 py-3", children: t('status') })] }) }), _jsxs("tbody", { children: [filtered.length === 0 && (_jsx("tr", { children: _jsx("td", { colSpan: 7, className: "text-center py-8 text-ink-400", children: t('noData') }) })), filtered.map((inv) => (_jsxs("tr", { className: "border-t border-ink-100 hover:bg-ink-50 cursor-pointer", onClick: () => (window.location.hash = `#/invoices/${inv.id}`), children: [_jsx("td", { className: "px-4 py-3 font-medium text-brand-700", children: inv.number }), _jsx("td", { className: "px-4 py-3 text-ink-700", children: inv.contact_name }), _jsx("td", { className: "px-4 py-3 text-ink-500", children: inv.issue_date }), _jsx("td", { className: "px-4 py-3 text-ink-500", children: inv.due_date ?? '-' }), _jsx("td", { className: "px-4 py-3 text-right font-medium", children: formatMoney(inv.total, inv.currency) }), _jsx("td", { className: "px-4 py-3 text-right text-ink-600", children: formatMoney(inv.total - inv.amount_paid, inv.currency) }), _jsx("td", { className: "px-4 py-3 text-right", children: _jsx(StatusBadge, { status: inv.status }) })] }, inv.id)))] })] }) })] }));
}
