import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { todayStr, addDays, formatMoney } from '../lib/format';
const emptyLine = () => ({
    description: '',
    quantity: 1,
    unit_price: 0,
    account_id: '',
    tax_rate_id: ''
});
export default function InvoiceForm() {
    const { activeCompany, settings, t } = useApp();
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [contacts, setContacts] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [taxRates, setTaxRates] = useState([]);
    const [contactId, setContactId] = useState('');
    const [issueDate, setIssueDate] = useState(todayStr());
    const [dueDate, setDueDate] = useState(addDays(todayStr(), 30));
    const [currency, setCurrency] = useState('HTG');
    const [exchangeRate, setExchangeRate] = useState(1);
    const [notes, setNotes] = useState('');
    const [terms, setTerms] = useState('');
    const [items, setItems] = useState([emptyLine()]);
    useEffect(() => {
        if (!activeCompany)
            return;
        window.api.contacts.list(activeCompany.id, 'customer').then((c) => setContacts(c));
        window.api.accounts.list(activeCompany.id).then((a) => {
            const list = a;
            setAccounts(list);
        });
        window.api.taxRates.list(activeCompany.id).then((r) => {
            const list = r;
            setTaxRates(list);
        });
        if (settings)
            setCurrency(settings.base_currency);
    }, [activeCompany, settings]);
    useEffect(() => {
        if (!activeCompany || !id)
            return;
        window.api.invoices.get(activeCompany.id, id).then((inv) => {
            const invoice = inv;
            if (!invoice)
                return;
            setContactId(invoice.contact_id);
            setIssueDate(invoice.issue_date);
            setDueDate(invoice.due_date ?? '');
            setCurrency(invoice.currency);
            setExchangeRate(invoice.exchange_rate);
            setNotes(invoice.notes ?? '');
            setTerms(invoice.terms ?? '');
            setItems(invoice.items.map((it) => ({
                description: it.description,
                quantity: it.quantity,
                unit_price: it.unit_price,
                account_id: it.account_id ?? '',
                tax_rate_id: it.tax_rate_id ?? ''
            })));
        });
    }, [activeCompany, id]);
    const updateItem = (idx, patch) => {
        setItems((list) => list.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
    };
    const addLine = () => setItems((list) => [...list, emptyLine()]);
    const removeLine = (idx) => setItems((list) => (list.length > 1 ? list.filter((_, i) => i !== idx) : list));
    const taxMap = new Map(taxRates.map((r) => [r.id, r.rate]));
    let subtotal = 0;
    let taxAmount = 0;
    for (const it of items) {
        const lineAmount = (it.quantity || 0) * (it.unit_price || 0);
        subtotal += lineAmount;
        if (it.tax_rate_id)
            taxAmount += lineAmount * ((taxMap.get(it.tax_rate_id) ?? 0) / 100);
    }
    const total = subtotal + taxAmount;
    const buildPayload = (status) => ({
        contact_id: contactId,
        issue_date: issueDate,
        due_date: dueDate || null,
        currency,
        exchange_rate: exchangeRate,
        notes,
        terms,
        status,
        items: items
            .filter((it) => it.description.trim())
            .map((it) => ({
            description: it.description,
            quantity: Number(it.quantity) || 0,
            unit_price: Number(it.unit_price) || 0,
            account_id: it.account_id || null,
            tax_rate_id: it.tax_rate_id || null
        }))
    });
    const handleSave = async (status) => {
        if (!activeCompany || !contactId || items.every((it) => !it.description.trim()))
            return;
        const payload = buildPayload(status);
        if (isEdit && id) {
            await window.api.invoices.update(activeCompany.id, id, payload);
            navigate(`/invoices/${id}`);
        }
        else {
            const inv = (await window.api.invoices.create(activeCompany.id, payload));
            navigate(`/invoices/${inv.id}`);
        }
    };
    const incomeAccounts = accounts.filter((a) => a.type === 'income');
    return (_jsxs("div", { className: "max-w-4xl", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900 mb-6", children: isEdit ? t('edit') : t('newInvoice') }), _jsxs("div", { className: "card p-6 space-y-6", children: [_jsxs("div", { className: "grid grid-cols-4 gap-4", children: [_jsxs("div", { className: "col-span-2", children: [_jsx("label", { className: "label", children: t('customer') }), _jsxs("select", { className: "input", value: contactId, onChange: (e) => setContactId(e.target.value), children: [_jsx("option", { value: "", children: "\u2014" }), contacts.map((c) => (_jsx("option", { value: c.id, children: c.name }, c.id)))] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('currency') }), _jsx("input", { className: "input", value: currency, onChange: (e) => setCurrency(e.target.value.toUpperCase()), maxLength: 3 })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('exchangeRate') }), _jsx("input", { className: "input", type: "number", step: "0.0001", value: exchangeRate, onChange: (e) => setExchangeRate(Number(e.target.value)) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('issueDate') }), _jsx("input", { className: "input", type: "date", value: issueDate, onChange: (e) => setIssueDate(e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('dueDate') }), _jsx("input", { className: "input", type: "date", value: dueDate, onChange: (e) => setDueDate(e.target.value) })] })] }), _jsxs("div", { children: [_jsx("label", { className: "label mb-2", children: t('items') }), _jsx("div", { className: "border border-ink-200 rounded-lg overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-ink-50 text-ink-500 text-xs uppercase", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left px-3 py-2 w-2/5", children: t('description') }), _jsx("th", { className: "text-left px-3 py-2", children: t('quantity') }), _jsx("th", { className: "text-left px-3 py-2", children: t('unitPrice') }), _jsx("th", { className: "text-left px-3 py-2", children: t('accounts') }), _jsx("th", { className: "text-left px-3 py-2", children: t('tax') }), _jsx("th", { className: "text-right px-3 py-2", children: t('amount') }), _jsx("th", {})] }) }), _jsx("tbody", { children: items.map((it, idx) => (_jsxs("tr", { className: "border-t border-ink-100", children: [_jsx("td", { className: "px-2 py-2", children: _jsx("input", { className: "input", value: it.description, onChange: (e) => updateItem(idx, { description: e.target.value }), placeholder: t('description') }) }), _jsx("td", { className: "px-2 py-2 w-24", children: _jsx("input", { className: "input", type: "number", min: "0", step: "0.01", value: it.quantity, onChange: (e) => updateItem(idx, { quantity: Number(e.target.value) }) }) }), _jsx("td", { className: "px-2 py-2 w-32", children: _jsx("input", { className: "input", type: "number", min: "0", step: "0.01", value: it.unit_price, onChange: (e) => updateItem(idx, { unit_price: Number(e.target.value) }) }) }), _jsx("td", { className: "px-2 py-2 w-40", children: _jsxs("select", { className: "input", value: it.account_id, onChange: (e) => updateItem(idx, { account_id: e.target.value }), children: [_jsx("option", { value: "", children: "\u2014" }), incomeAccounts.map((a) => (_jsx("option", { value: a.id, children: a.name }, a.id)))] }) }), _jsx("td", { className: "px-2 py-2 w-32", children: _jsxs("select", { className: "input", value: it.tax_rate_id, onChange: (e) => updateItem(idx, { tax_rate_id: e.target.value }), children: [_jsx("option", { value: "", children: "\u2014" }), taxRates.map((r) => (_jsxs("option", { value: r.id, children: [r.name, " (", r.rate, "%)"] }, r.id)))] }) }), _jsx("td", { className: "px-3 py-2 text-right font-medium", children: formatMoney((it.quantity || 0) * (it.unit_price || 0), currency) }), _jsx("td", { className: "px-2 py-2", children: _jsx("button", { type: "button", onClick: () => removeLine(idx), className: "text-red-400 hover:text-red-600", children: "\u2715" }) })] }, idx))) })] }) }), _jsxs("button", { type: "button", onClick: addLine, className: "text-sm text-brand-600 mt-2 hover:underline", children: ["+ ", t('addItem')] })] }), _jsx("div", { className: "flex justify-end", children: _jsxs("div", { className: "w-64 space-y-1.5 text-sm", children: [_jsxs("div", { className: "flex justify-between text-ink-600", children: [_jsx("span", { children: t('subtotal') }), _jsx("span", { children: formatMoney(subtotal, currency) })] }), _jsxs("div", { className: "flex justify-between text-ink-600", children: [_jsx("span", { children: t('tax') }), _jsx("span", { children: formatMoney(taxAmount, currency) })] }), _jsxs("div", { className: "flex justify-between font-bold text-ink-900 text-base pt-1 border-t border-ink-200", children: [_jsx("span", { children: t('total') }), _jsx("span", { children: formatMoney(total, currency) })] })] }) }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('notes') }), _jsx("textarea", { className: "input", rows: 3, value: notes, onChange: (e) => setNotes(e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('terms') }), _jsx("textarea", { className: "input", rows: 3, value: terms, onChange: (e) => setTerms(e.target.value) })] })] }), _jsxs("div", { className: "flex gap-3 pt-2", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "btn-secondary flex-1", children: t('cancel') }), _jsx("button", { type: "button", onClick: () => handleSave('draft'), className: "btn-secondary flex-1", children: t('saveDraft') }), _jsx("button", { type: "button", onClick: () => handleSave('sent'), className: "btn-primary flex-1", children: t('saveSend') })] })] })] }));
}
