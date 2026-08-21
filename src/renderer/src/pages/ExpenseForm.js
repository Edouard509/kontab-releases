import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { todayStr } from '../lib/format';
export default function ExpenseForm() {
    const { activeCompany, settings, t } = useApp();
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [vendors, setVendors] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [form, setForm] = useState({
        date: todayStr(),
        vendor_id: '',
        account_id: '',
        description: '',
        amount: 0,
        tax_amount: 0,
        currency: 'HTG',
        exchange_rate: 1,
        payment_method: 'cash',
        reference: '',
        status: 'paid'
    });
    useEffect(() => {
        if (!activeCompany)
            return;
        window.api.contacts.list(activeCompany.id, 'vendor').then((v) => setVendors(v));
        window.api.accounts.list(activeCompany.id).then((a) => {
            const list = a.filter((acc) => acc.type === 'expense');
            setAccounts(list);
        });
        if (settings)
            setForm((f) => ({ ...f, currency: settings.base_currency }));
    }, [activeCompany, settings]);
    useEffect(() => {
        if (!activeCompany || !id)
            return;
        window.api.expenses.get(activeCompany.id, id).then((e) => {
            const exp = e;
            if (exp) {
                setForm({
                    date: exp.date,
                    vendor_id: exp.vendor_id ?? '',
                    account_id: exp.account_id ?? '',
                    description: exp.description ?? '',
                    amount: exp.amount,
                    tax_amount: exp.tax_amount,
                    currency: exp.currency,
                    exchange_rate: exp.exchange_rate,
                    payment_method: exp.payment_method,
                    reference: exp.reference ?? '',
                    status: exp.status
                });
            }
        });
    }, [activeCompany, id]);
    const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!activeCompany)
            return;
        const payload = {
            ...form,
            vendor_id: form.vendor_id || null,
            account_id: form.account_id || null,
            reference: form.reference || null
        };
        if (isEdit && id) {
            await window.api.expenses.update(activeCompany.id, id, payload);
        }
        else {
            await window.api.expenses.create(activeCompany.id, payload);
        }
        navigate('/expenses');
    };
    return (_jsxs("div", { className: "max-w-xl", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900 mb-6", children: isEdit ? t('edit') : t('newExpense') }), _jsxs("form", { onSubmit: handleSubmit, className: "card p-6 space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('date') }), _jsx("input", { className: "input", type: "date", value: form.date, onChange: (e) => set('date', e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('vendor') }), _jsxs("select", { className: "input", value: form.vendor_id, onChange: (e) => set('vendor_id', e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), vendors.map((v) => (_jsx("option", { value: v.id, children: v.name }, v.id)))] })] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('accounts') }), _jsxs("select", { className: "input", value: form.account_id, onChange: (e) => set('account_id', e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), accounts.map((a) => (_jsx("option", { value: a.id, children: a.name }, a.id)))] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('description') }), _jsx("input", { className: "input", value: form.description, onChange: (e) => set('description', e.target.value) })] }), _jsxs("div", { className: "grid grid-cols-3 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('amount') }), _jsx("input", { className: "input", type: "number", step: "0.01", value: form.amount, onChange: (e) => set('amount', Number(e.target.value)) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('tax') }), _jsx("input", { className: "input", type: "number", step: "0.01", value: form.tax_amount, onChange: (e) => set('tax_amount', Number(e.target.value)) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('currency') }), _jsx("input", { className: "input", value: form.currency, onChange: (e) => set('currency', e.target.value.toUpperCase()), maxLength: 3 })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('paymentMethod') }), _jsx("select", { className: "input", value: form.payment_method, onChange: (e) => set('payment_method', e.target.value), children: ['cash', 'check', 'transfer', 'card', 'mobile', 'other'].map((m) => (_jsx("option", { value: m, children: t(m) }, m))) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('status') }), _jsxs("select", { className: "input", value: form.status, onChange: (e) => set('status', e.target.value), children: [_jsx("option", { value: "paid", children: t('paid') }), _jsx("option", { value: "unpaid", children: t('unpaid') })] })] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('reference') }), _jsx("input", { className: "input", value: form.reference, onChange: (e) => set('reference', e.target.value) })] }), _jsxs("div", { className: "flex gap-3 pt-2", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "btn-secondary flex-1", children: t('cancel') }), _jsx("button", { type: "submit", className: "btn-primary flex-1", children: t('save') })] })] })] }));
}
