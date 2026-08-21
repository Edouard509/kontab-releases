import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
export default function Expenses() {
    const { activeCompany, t } = useApp();
    const [expenses, setExpenses] = useState([]);
    const load = async () => {
        if (!activeCompany)
            return;
        const list = (await window.api.expenses.list(activeCompany.id));
        setExpenses(list);
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCompany]);
    const handleDelete = async (id) => {
        if (!activeCompany)
            return;
        if (!confirm(t('confirmDelete')))
            return;
        await window.api.expenses.delete(activeCompany.id, id);
        load();
    };
    return (_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900", children: t('expenses') }), _jsxs(Link, { to: "/expenses/new", className: "btn-primary", children: ["+ ", t('newExpense')] })] }), _jsx("div", { className: "card overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-ink-50 text-ink-500 text-xs uppercase", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left px-4 py-3", children: t('date') }), _jsx("th", { className: "text-left px-4 py-3", children: t('vendor') }), _jsx("th", { className: "text-left px-4 py-3", children: t('accounts') }), _jsx("th", { className: "text-left px-4 py-3", children: t('description') }), _jsx("th", { className: "text-right px-4 py-3", children: t('amount') }), _jsx("th", { className: "text-right px-4 py-3", children: t('status') }), _jsx("th", { className: "text-right px-4 py-3", children: t('actions') })] }) }), _jsxs("tbody", { children: [expenses.length === 0 && (_jsx("tr", { children: _jsx("td", { colSpan: 7, className: "text-center py-8 text-ink-400", children: t('noData') }) })), expenses.map((ex) => (_jsxs("tr", { className: "border-t border-ink-100 hover:bg-ink-50", children: [_jsx("td", { className: "px-4 py-3 text-ink-500", children: ex.date }), _jsx("td", { className: "px-4 py-3 text-ink-700", children: ex.vendor_name ?? '-' }), _jsx("td", { className: "px-4 py-3 text-ink-500", children: ex.account_name ?? '-' }), _jsx("td", { className: "px-4 py-3 text-ink-500", children: ex.description }), _jsx("td", { className: "px-4 py-3 text-right font-medium", children: formatMoney(ex.amount + ex.tax_amount, ex.currency) }), _jsx("td", { className: "px-4 py-3 text-right", children: _jsx(StatusBadge, { status: ex.status }) }), _jsxs("td", { className: "px-4 py-3 text-right space-x-3", children: [_jsx(Link, { to: `/expenses/${ex.id}/edit`, className: "text-brand-600 hover:underline", children: t('edit') }), _jsx("button", { onClick: () => handleDelete(ex.id), className: "text-red-500 hover:underline", children: t('delete') })] })] }, ex.id)))] })] }) })] }));
}
