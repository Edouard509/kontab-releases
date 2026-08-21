import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatMoney, todayStr } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
export default function InvoiceView() {
    const { activeCompany, t } = useApp();
    const { id } = useParams();
    const navigate = useNavigate();
    const [invoice, setInvoice] = useState(null);
    const [showPayment, setShowPayment] = useState(false);
    const [payAmount, setPayAmount] = useState(0);
    const [payDate, setPayDate] = useState(todayStr());
    const [payMethod, setPayMethod] = useState('cash');
    const [payRef, setPayRef] = useState('');
    const load = async () => {
        if (!activeCompany || !id)
            return;
        const inv = (await window.api.invoices.get(activeCompany.id, id));
        setInvoice(inv);
        if (inv)
            setPayAmount(Math.round((inv.total - inv.amount_paid) * 100) / 100);
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCompany, id]);
    if (!invoice)
        return _jsx("div", { className: "text-ink-400", children: "\u2026" });
    const balance = Math.round((invoice.total - invoice.amount_paid) * 100) / 100;
    const handleDelete = async () => {
        if (!activeCompany || !id)
            return;
        if (!confirm(t('confirmDelete')))
            return;
        await window.api.invoices.delete(activeCompany.id, id);
        navigate('/invoices');
    };
    const handleExport = async () => {
        if (!activeCompany || !id)
            return;
        await window.api.pdf.exportInvoice(activeCompany.id, id);
    };
    const handleRecordPayment = async (e) => {
        e.preventDefault();
        if (!activeCompany || !id)
            return;
        await window.api.payments.create(activeCompany.id, {
            invoice_id: id,
            date: payDate,
            amount: payAmount,
            currency: invoice.currency,
            exchange_rate: invoice.exchange_rate,
            method: payMethod,
            reference: payRef || null,
            notes: null
        });
        setShowPayment(false);
        load();
    };
    return (_jsxs("div", { className: "max-w-3xl", children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900", children: invoice.number }), _jsx("div", { className: "text-sm text-ink-500 mt-1", children: invoice.contact?.name })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(StatusBadge, { status: invoice.status }), _jsx(Link, { to: `/invoices/${id}/edit`, className: "btn-secondary", children: t('edit') }), _jsx("button", { onClick: handleExport, className: "btn-secondary", children: t('exportPdf') }), _jsx("button", { onClick: handleDelete, className: "btn-secondary text-red-500", children: t('delete') })] })] }), _jsxs("div", { className: "card p-6 mb-4", children: [_jsxs("div", { className: "grid grid-cols-3 gap-4 text-sm mb-6", children: [_jsxs("div", { children: [_jsx("div", { className: "text-ink-400 text-xs mb-1", children: t('issueDate') }), _jsx("div", { className: "font-medium", children: invoice.issue_date })] }), _jsxs("div", { children: [_jsx("div", { className: "text-ink-400 text-xs mb-1", children: t('dueDate') }), _jsx("div", { className: "font-medium", children: invoice.due_date ?? '-' })] }), _jsxs("div", { children: [_jsx("div", { className: "text-ink-400 text-xs mb-1", children: t('currency') }), _jsx("div", { className: "font-medium", children: invoice.currency })] })] }), _jsxs("table", { className: "w-full text-sm mb-4", children: [_jsx("thead", { className: "text-ink-400 text-xs uppercase border-b border-ink-100", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left py-2", children: t('description') }), _jsx("th", { className: "text-right py-2", children: t('quantity') }), _jsx("th", { className: "text-right py-2", children: t('unitPrice') }), _jsx("th", { className: "text-right py-2", children: t('amount') })] }) }), _jsx("tbody", { children: invoice.items.map((it) => (_jsxs("tr", { className: "border-b border-ink-50", children: [_jsx("td", { className: "py-2", children: it.description }), _jsx("td", { className: "py-2 text-right", children: it.quantity }), _jsx("td", { className: "py-2 text-right", children: formatMoney(it.unit_price, invoice.currency) }), _jsx("td", { className: "py-2 text-right font-medium", children: formatMoney(it.amount, invoice.currency) })] }, it.id))) })] }), _jsx("div", { className: "flex justify-end", children: _jsxs("div", { className: "w-64 space-y-1.5 text-sm", children: [_jsxs("div", { className: "flex justify-between text-ink-600", children: [_jsx("span", { children: t('subtotal') }), _jsx("span", { children: formatMoney(invoice.subtotal, invoice.currency) })] }), _jsxs("div", { className: "flex justify-between text-ink-600", children: [_jsx("span", { children: t('tax') }), _jsx("span", { children: formatMoney(invoice.tax_amount, invoice.currency) })] }), _jsxs("div", { className: "flex justify-between font-bold text-ink-900 border-t border-ink-200 pt-1", children: [_jsx("span", { children: t('total') }), _jsx("span", { children: formatMoney(invoice.total, invoice.currency) })] }), _jsxs("div", { className: "flex justify-between text-ink-500", children: [_jsx("span", { children: t('amountPaid') }), _jsx("span", { children: formatMoney(invoice.amount_paid, invoice.currency) })] }), _jsxs("div", { className: "flex justify-between font-bold text-brand-700", children: [_jsx("span", { children: t('balanceDue') }), _jsx("span", { children: formatMoney(balance, invoice.currency) })] })] }) })] }), _jsxs("div", { className: "card p-6", children: [_jsxs("div", { className: "flex items-center justify-between mb-4", children: [_jsx("h2", { className: "font-semibold text-ink-800", children: t('payments') }), balance > 0 && (_jsxs("button", { onClick: () => setShowPayment(!showPayment), className: "btn-primary text-sm", children: ["+ ", t('recordPayment')] }))] }), showPayment && (_jsxs("form", { onSubmit: handleRecordPayment, className: "grid grid-cols-4 gap-3 mb-4 items-end", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('amount') }), _jsx("input", { className: "input", type: "number", step: "0.01", value: payAmount, onChange: (e) => setPayAmount(Number(e.target.value)) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('paymentDate') }), _jsx("input", { className: "input", type: "date", value: payDate, onChange: (e) => setPayDate(e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('paymentMethod') }), _jsx("select", { className: "input", value: payMethod, onChange: (e) => setPayMethod(e.target.value), children: ['cash', 'check', 'transfer', 'card', 'mobile', 'other'].map((m) => (_jsx("option", { value: m, children: t(m) }, m))) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('reference') }), _jsx("input", { className: "input", value: payRef, onChange: (e) => setPayRef(e.target.value) })] }), _jsx("div", { className: "col-span-4", children: _jsx("button", { type: "submit", className: "btn-primary", children: t('save') }) })] })), !invoice.payments?.length ? (_jsx("div", { className: "text-sm text-ink-400 py-4 text-center", children: t('noData') })) : (_jsx("table", { className: "w-full text-sm", children: _jsx("tbody", { children: invoice.payments.map((p) => (_jsxs("tr", { className: "border-t border-ink-100", children: [_jsx("td", { className: "py-2", children: p.date }), _jsx("td", { className: "py-2 text-ink-500", children: t(p.method) }), _jsx("td", { className: "py-2 text-ink-500", children: p.reference }), _jsx("td", { className: "py-2 text-right font-medium", children: formatMoney(p.amount, p.currency) })] }, p.id))) }) }))] })] }));
}
