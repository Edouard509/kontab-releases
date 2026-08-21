import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
const TYPE_LABELS = {
    asset: 'asset',
    liability: 'liability',
    equity: 'equity',
    income: 'income',
    expense: 'expenseType'
};
export default function AccountsPage() {
    const { activeCompany, t } = useApp();
    const [accounts, setAccounts] = useState([]);
    const [taxRates, setTaxRates] = useState([]);
    const [newAccount, setNewAccount] = useState({ code: '', name: '', type: 'expense' });
    const [newTax, setNewTax] = useState({ name: '', rate: 0 });
    const load = async () => {
        if (!activeCompany)
            return;
        setAccounts((await window.api.accounts.list(activeCompany.id)));
        setTaxRates((await window.api.taxRates.list(activeCompany.id)));
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCompany]);
    const handleAddAccount = async (e) => {
        e.preventDefault();
        if (!activeCompany || !newAccount.code || !newAccount.name)
            return;
        await window.api.accounts.create(activeCompany.id, newAccount);
        setNewAccount({ code: '', name: '', type: 'expense' });
        load();
    };
    const handleAddTax = async (e) => {
        e.preventDefault();
        if (!activeCompany || !newTax.name)
            return;
        await window.api.taxRates.create(activeCompany.id, newTax);
        setNewTax({ name: '', rate: 0 });
        load();
    };
    return (_jsxs("div", { className: "max-w-3xl space-y-8", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900 mb-6", children: t('chartOfAccounts') }), _jsx("div", { className: "card overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-ink-50 text-ink-500 text-xs uppercase", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left px-4 py-3", children: t('accountCode') }), _jsx("th", { className: "text-left px-4 py-3", children: t('name') }), _jsx("th", { className: "text-left px-4 py-3", children: t('accountType') })] }) }), _jsx("tbody", { children: accounts.map((a) => (_jsxs("tr", { className: "border-t border-ink-100", children: [_jsx("td", { className: "px-4 py-2.5 text-ink-500", children: a.code }), _jsx("td", { className: "px-4 py-2.5 font-medium", children: a.name }), _jsx("td", { className: "px-4 py-2.5 text-ink-500", children: t(TYPE_LABELS[a.type]) })] }, a.id))) })] }) }), _jsxs("form", { onSubmit: handleAddAccount, className: "card p-4 mt-4 flex gap-3 items-end", children: [_jsxs("div", { className: "w-24", children: [_jsx("label", { className: "label", children: t('accountCode') }), _jsx("input", { className: "input", value: newAccount.code, onChange: (e) => setNewAccount((f) => ({ ...f, code: e.target.value })) })] }), _jsxs("div", { className: "flex-1", children: [_jsx("label", { className: "label", children: t('name') }), _jsx("input", { className: "input", value: newAccount.name, onChange: (e) => setNewAccount((f) => ({ ...f, name: e.target.value })) })] }), _jsxs("div", { className: "w-40", children: [_jsx("label", { className: "label", children: t('accountType') }), _jsxs("select", { className: "input", value: newAccount.type, onChange: (e) => setNewAccount((f) => ({ ...f, type: e.target.value })), children: [_jsx("option", { value: "asset", children: t('asset') }), _jsx("option", { value: "liability", children: t('liability') }), _jsx("option", { value: "equity", children: t('equity') }), _jsx("option", { value: "income", children: t('income') }), _jsx("option", { value: "expense", children: t('expenseType') })] })] }), _jsxs("button", { type: "submit", className: "btn-primary", children: ["+ ", t('save')] })] })] }), _jsxs("div", { children: [_jsx("h2", { className: "text-xl font-bold text-ink-900 mb-4", children: t('taxRates') }), _jsx("div", { className: "card overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-ink-50 text-ink-500 text-xs uppercase", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left px-4 py-3", children: t('name') }), _jsx("th", { className: "text-right px-4 py-3", children: t('taxRate') })] }) }), _jsx("tbody", { children: taxRates.map((r) => (_jsxs("tr", { className: "border-t border-ink-100", children: [_jsx("td", { className: "px-4 py-2.5 font-medium", children: r.name }), _jsxs("td", { className: "px-4 py-2.5 text-right", children: [r.rate, "%"] })] }, r.id))) })] }) }), _jsxs("form", { onSubmit: handleAddTax, className: "card p-4 mt-4 flex gap-3 items-end", children: [_jsxs("div", { className: "flex-1", children: [_jsx("label", { className: "label", children: t('name') }), _jsx("input", { className: "input", value: newTax.name, onChange: (e) => setNewTax((f) => ({ ...f, name: e.target.value })) })] }), _jsxs("div", { className: "w-32", children: [_jsxs("label", { className: "label", children: [t('taxRate'), " (%)"] }), _jsx("input", { className: "input", type: "number", step: "0.01", value: newTax.rate, onChange: (e) => setNewTax((f) => ({ ...f, rate: Number(e.target.value) })) })] }), _jsxs("button", { type: "submit", className: "btn-primary", children: ["+ ", t('save')] })] })] })] }));
}
