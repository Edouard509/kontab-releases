import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useApp } from '../context/AppContext';
const COUNTRIES = [
    { code: 'HT', currency: 'HTG', labelKey: 'haiti' },
    { code: 'US', currency: 'USD', labelKey: 'usa' },
    { code: 'CA', currency: 'CAD', labelKey: 'canada' },
    { code: 'MX', currency: 'MXN', labelKey: 'mexico' },
    { code: 'BR', currency: 'BRL', labelKey: 'brazil' },
    { code: 'DO', currency: 'DOP', labelKey: 'dominicanRepublic' },
    { code: 'OTHER', currency: 'USD', labelKey: 'other_country' }
];
export default function CompanyGate() {
    const { companies, refreshCompanies, selectCompany, t, lang } = useApp();
    const [showForm, setShowForm] = useState(companies.length === 0);
    const [name, setName] = useState('');
    const [country, setCountry] = useState('HT');
    const [currency, setCurrency] = useState('HTG');
    const [busy, setBusy] = useState(false);
    const handleCountryChange = (code) => {
        setCountry(code);
        const found = COUNTRIES.find((c) => c.code === code);
        if (found)
            setCurrency(found.currency);
    };
    const handleCreate = async (e) => {
        e.preventDefault();
        if (!name.trim())
            return;
        setBusy(true);
        const meta = (await window.api.companies.create({ name, country, currency }));
        await refreshCompanies();
        await selectCompany(meta.id);
        setBusy(false);
    };
    return (_jsx("div", { className: "h-full flex items-center justify-center bg-gradient-to-br from-brand-950 via-ink-950 to-ink-900 p-8", children: _jsxs("div", { className: "w-full max-w-xl", children: [_jsxs("div", { className: "text-center mb-8", children: [_jsx("div", { className: "text-4xl font-bold text-white mb-2", children: "Kontab" }), _jsx("div", { className: "text-brand-300 text-sm", children: lang === 'ht'
                                ? 'Kontabilite ak fakti pou biznis ou an Ayiti'
                                : lang === 'fr'
                                    ? 'Comptabilité et facturation pour votre entreprise'
                                    : 'Accounting and invoicing for your business' })] }), _jsxs("div", { className: "card p-6", children: [!showForm && companies.length > 0 && (_jsxs(_Fragment, { children: [_jsx("h2", { className: "text-sm font-semibold text-ink-700 mb-3", children: t('selectCompany') }), _jsx("div", { className: "space-y-2 max-h-72 overflow-y-auto", children: companies.map((c) => (_jsxs("button", { onClick: () => selectCompany(c.id), className: "w-full text-left px-4 py-3 rounded-lg border border-ink-100 hover:border-brand-400 hover:bg-brand-50 transition-colors flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("div", { className: "font-medium text-ink-800", children: c.name }), _jsxs("div", { className: "text-xs text-ink-400", children: [c.country, " \u00B7 ", c.currency] })] }), _jsx("span", { className: "text-brand-600", children: "\u2192" })] }, c.id))) }), _jsxs("button", { onClick: () => setShowForm(true), className: "btn-secondary w-full mt-4", children: ["+ ", t('newCompany')] })] })), showForm && (_jsxs("form", { onSubmit: handleCreate, children: [_jsx("h2", { className: "text-sm font-semibold text-ink-700 mb-4", children: t('createCompany') }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('companyName') }), _jsx("input", { className: "input", value: name, onChange: (e) => setName(e.target.value), placeholder: "Ex: Boutik Marie SA", required: true, autoFocus: true })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('country') }), _jsx("select", { className: "input", value: country, onChange: (e) => handleCountryChange(e.target.value), children: COUNTRIES.map((c) => (_jsx("option", { value: c.code, children: t(c.labelKey) }, c.code))) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('currency') }), _jsx("input", { className: "input", value: currency, onChange: (e) => setCurrency(e.target.value.toUpperCase()), maxLength: 3 })] })] })] }), _jsxs("div", { className: "flex gap-3 mt-6", children: [companies.length > 0 && (_jsx("button", { type: "button", className: "btn-secondary flex-1", onClick: () => setShowForm(false), children: t('cancel') })), _jsx("button", { type: "submit", className: "btn-primary flex-1", disabled: busy, children: t('createCompany') })] })] }))] })] }) }));
}
