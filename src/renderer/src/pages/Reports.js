import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatMoney, todayStr } from '../lib/format';
export default function Reports() {
    const { activeCompany, settings, t } = useApp();
    const [tab, setTab] = useState('pnl');
    const currency = settings?.base_currency || 'HTG';
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        .toISOString()
        .slice(0, 10);
    const [periodStart, setPeriodStart] = useState(monthStart);
    const [periodEnd, setPeriodEnd] = useState(todayStr());
    const [asOf, setAsOf] = useState(todayStr());
    const [pnl, setPnl] = useState(null);
    const [balance, setBalance] = useState(null);
    const [aging, setAging] = useState([]);
    const loadPnl = async () => {
        if (!activeCompany)
            return;
        const r = (await window.api.reports.profitAndLoss(activeCompany.id, periodStart, periodEnd));
        setPnl(r);
    };
    const loadBalance = async () => {
        if (!activeCompany)
            return;
        const r = (await window.api.reports.balanceSheet(activeCompany.id, asOf));
        setBalance(r);
    };
    const loadAging = async () => {
        if (!activeCompany)
            return;
        const r = (await window.api.reports.arAging(activeCompany.id));
        setAging(r);
    };
    useEffect(() => {
        if (tab === 'pnl')
            loadPnl();
        if (tab === 'balance')
            loadBalance();
        if (tab === 'aging')
            loadAging();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, activeCompany]);
    return (_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900 mb-6", children: t('reports') }), _jsx("div", { className: "flex gap-2 mb-5", children: ['pnl', 'balance', 'aging'].map((key) => (_jsx("button", { onClick: () => setTab(key), className: `px-4 py-2 rounded-lg text-sm font-medium ${tab === key ? 'bg-brand-700 text-white' : 'bg-white border border-ink-200 text-ink-600'}`, children: key === 'pnl' ? t('profitAndLoss') : key === 'balance' ? t('balanceSheet') : t('arAging') }, key))) }), tab === 'pnl' && (_jsxs("div", { children: [_jsxs("div", { className: "flex items-end gap-3 mb-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('from') }), _jsx("input", { className: "input", type: "date", value: periodStart, onChange: (e) => setPeriodStart(e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('to') }), _jsx("input", { className: "input", type: "date", value: periodEnd, onChange: (e) => setPeriodEnd(e.target.value) })] }), _jsx("button", { onClick: loadPnl, className: "btn-primary", children: t('generate') })] }), pnl && (_jsxs("div", { className: "card p-6", children: [_jsx("h3", { className: "font-semibold text-ink-800 mb-2", children: t('income') }), _jsx("table", { className: "w-full text-sm mb-4", children: _jsxs("tbody", { children: [pnl.income.map((r) => (_jsxs("tr", { className: "border-t border-ink-50", children: [_jsx("td", { className: "py-1.5", children: r.account.name }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(r.total, currency) })] }, r.account.id))), _jsxs("tr", { className: "border-t border-ink-200 font-semibold", children: [_jsx("td", { className: "py-1.5", children: t('total') }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(pnl.totalIncome, currency) })] })] }) }), _jsx("h3", { className: "font-semibold text-ink-800 mb-2", children: t('expenses') }), _jsx("table", { className: "w-full text-sm mb-4", children: _jsxs("tbody", { children: [pnl.expense.map((r) => (_jsxs("tr", { className: "border-t border-ink-50", children: [_jsx("td", { className: "py-1.5", children: r.account.name }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(r.total, currency) })] }, r.account.id))), _jsxs("tr", { className: "border-t border-ink-200 font-semibold", children: [_jsx("td", { className: "py-1.5", children: t('total') }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(pnl.totalExpense, currency) })] })] }) }), _jsxs("div", { className: "flex justify-between text-lg font-bold text-brand-700 border-t border-ink-200 pt-3", children: [_jsx("span", { children: t('netIncome') }), _jsx("span", { children: formatMoney(pnl.netIncome, currency) })] })] }))] })), tab === 'balance' && (_jsxs("div", { children: [_jsxs("div", { className: "flex items-end gap-3 mb-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('asOf') }), _jsx("input", { className: "input", type: "date", value: asOf, onChange: (e) => setAsOf(e.target.value) })] }), _jsx("button", { onClick: loadBalance, className: "btn-primary", children: t('generate') })] }), balance && (_jsxs("div", { className: "card p-6 space-y-6", children: [_jsxs("div", { children: [_jsx("h3", { className: "font-semibold text-ink-800 mb-2", children: t('assets') }), _jsx("table", { className: "w-full text-sm", children: _jsxs("tbody", { children: [balance.assets.map((r) => (_jsxs("tr", { className: "border-t border-ink-50", children: [_jsx("td", { className: "py-1.5", children: r.account.name }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(r.total, currency) })] }, r.account.id))), _jsxs("tr", { className: "border-t border-ink-200 font-semibold", children: [_jsx("td", { className: "py-1.5", children: t('total') }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(balance.totalAssets, currency) })] })] }) })] }), _jsxs("div", { children: [_jsx("h3", { className: "font-semibold text-ink-800 mb-2", children: t('liabilities') }), _jsx("table", { className: "w-full text-sm", children: _jsxs("tbody", { children: [balance.liabilities.map((r) => (_jsxs("tr", { className: "border-t border-ink-50", children: [_jsx("td", { className: "py-1.5", children: r.account.name }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(r.total, currency) })] }, r.account.id))), _jsxs("tr", { className: "border-t border-ink-200 font-semibold", children: [_jsx("td", { className: "py-1.5", children: t('total') }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(balance.totalLiabilities, currency) })] })] }) })] }), _jsxs("div", { children: [_jsx("h3", { className: "font-semibold text-ink-800 mb-2", children: t('equity') }), _jsx("table", { className: "w-full text-sm", children: _jsx("tbody", { children: balance.equity.map((r) => (_jsxs("tr", { className: "border-t border-ink-50", children: [_jsx("td", { className: "py-1.5", children: r.account.name }), _jsx("td", { className: "py-1.5 text-right", children: formatMoney(r.total, currency) })] }, r.account.id))) }) })] })] })), _jsx("p", { className: "text-xs text-ink-400 mt-4", children: t('warningNotDoubleEntry') })] })), tab === 'aging' && (_jsx("div", { className: "card overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-ink-50 text-ink-500 text-xs uppercase", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left px-4 py-3", children: t('contact') }), _jsx("th", { className: "text-right px-4 py-3", children: t('current') }), _jsx("th", { className: "text-right px-4 py-3", children: t('days30') }), _jsx("th", { className: "text-right px-4 py-3", children: t('days60') }), _jsx("th", { className: "text-right px-4 py-3", children: t('days90plus') }), _jsx("th", { className: "text-right px-4 py-3", children: t('total') })] }) }), _jsxs("tbody", { children: [aging.length === 0 && (_jsx("tr", { children: _jsx("td", { colSpan: 6, className: "text-center py-8 text-ink-400", children: t('noData') }) })), aging.map((row) => (_jsxs("tr", { className: "border-t border-ink-100", children: [_jsx("td", { className: "px-4 py-3 font-medium", children: row.contact.name }), _jsx("td", { className: "px-4 py-3 text-right", children: formatMoney(row.current, currency) }), _jsx("td", { className: "px-4 py-3 text-right", children: formatMoney(row.days30, currency) }), _jsx("td", { className: "px-4 py-3 text-right", children: formatMoney(row.days60, currency) }), _jsx("td", { className: "px-4 py-3 text-right text-red-600", children: formatMoney(row.days90plus, currency) }), _jsx("td", { className: "px-4 py-3 text-right font-semibold", children: formatMoney(row.total, currency) })] }, row.contact.id)))] })] }) }))] }));
}
