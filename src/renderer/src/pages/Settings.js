import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
export default function Settings() {
    const { activeCompany, settings, refreshSettings, t, lang, setLang } = useApp();
    const [form, setForm] = useState({
        company_name: '',
        company_address: '',
        company_phone: '',
        company_email: '',
        company_tax_id: '',
        base_currency: 'HTG',
        second_currency: 'USD',
        exchange_rate: '132',
        invoice_prefix: 'FAK'
    });
    const [saved, setSaved] = useState(false);
    useEffect(() => {
        if (settings) {
            setForm((f) => ({
                ...f,
                company_name: settings.company_name ?? activeCompany?.name ?? '',
                company_address: settings.company_address ?? '',
                company_phone: settings.company_phone ?? '',
                company_email: settings.company_email ?? '',
                company_tax_id: settings.company_tax_id ?? '',
                base_currency: settings.base_currency ?? 'HTG',
                second_currency: settings.second_currency ?? 'USD',
                exchange_rate: settings.exchange_rate ?? '132',
                invoice_prefix: settings.invoice_prefix ?? 'FAK'
            }));
        }
    }, [settings, activeCompany]);
    const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    const handleSave = async (e) => {
        e.preventDefault();
        if (!activeCompany)
            return;
        await window.api.settings.update(activeCompany.id, form);
        await refreshSettings();
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };
    const handleLogo = async () => {
        if (!activeCompany)
            return;
        await window.api.companies.setLogo(activeCompany.id);
    };
    return (_jsxs("div", { className: "max-w-2xl space-y-8", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900", children: t('settings') }), _jsxs("div", { className: "card p-6", children: [_jsx("h2", { className: "font-semibold text-ink-800 mb-4", children: t('language') }), _jsx("div", { className: "flex gap-2", children: ['ht', 'fr', 'en'].map((l) => (_jsx("button", { onClick: () => setLang(l), className: `px-4 py-2 rounded-lg text-sm font-medium ${lang === l ? 'bg-brand-700 text-white' : 'bg-white border border-ink-200 text-ink-600'}`, children: l === 'ht' ? 'Kreyòl Ayisyen' : l === 'fr' ? 'Français' : 'English' }, l))) })] }), _jsxs("form", { onSubmit: handleSave, className: "card p-6 space-y-4", children: [_jsx("h2", { className: "font-semibold text-ink-800", children: t('companyProfile') }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('companyName') }), _jsx("input", { className: "input", value: form.company_name, onChange: (e) => set('company_name', e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('address') }), _jsx("input", { className: "input", value: form.company_address, onChange: (e) => set('company_address', e.target.value) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('phone') }), _jsx("input", { className: "input", value: form.company_phone, onChange: (e) => set('company_phone', e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('email') }), _jsx("input", { className: "input", value: form.company_email, onChange: (e) => set('company_email', e.target.value) })] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('taxId') }), _jsx("input", { className: "input", value: form.company_tax_id, onChange: (e) => set('company_tax_id', e.target.value) })] }), _jsx("div", { children: _jsx("button", { type: "button", onClick: handleLogo, className: "btn-secondary", children: t('uploadLogo') }) }), _jsx("h2", { className: "font-semibold text-ink-800 pt-2", children: t('currency') }), _jsxs("div", { className: "grid grid-cols-3 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('baseCurrency') }), _jsx("input", { className: "input", value: form.base_currency, onChange: (e) => set('base_currency', e.target.value.toUpperCase()), maxLength: 3 })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('secondCurrency') }), _jsx("input", { className: "input", value: form.second_currency, onChange: (e) => set('second_currency', e.target.value.toUpperCase()), maxLength: 3 })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('exchangeRate') }), _jsx("input", { className: "input", type: "number", step: "0.0001", value: form.exchange_rate, onChange: (e) => set('exchange_rate', e.target.value) })] })] }), _jsx("h2", { className: "font-semibold text-ink-800 pt-2", children: t('invoices') }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('invoicePrefix') }), _jsx("input", { className: "input max-w-[150px]", value: form.invoice_prefix, onChange: (e) => set('invoice_prefix', e.target.value) })] }), _jsxs("div", { className: "flex items-center gap-3 pt-2", children: [_jsx("button", { type: "submit", className: "btn-primary", children: t('save') }), saved && _jsxs("span", { className: "text-sm text-brand-600", children: ["\u2713 ", t('save')] })] })] })] }));
}
