import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
export default function ContactForm() {
    const { activeCompany, t } = useApp();
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const [form, setForm] = useState({
        kind: 'customer',
        name: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        country: '',
        tax_id: '',
        notes: ''
    });
    useEffect(() => {
        if (!activeCompany || !id)
            return;
        window.api.contacts.get(activeCompany.id, id).then((c) => {
            const contact = c;
            if (contact) {
                setForm({
                    kind: contact.kind,
                    name: contact.name,
                    email: contact.email ?? '',
                    phone: contact.phone ?? '',
                    address: contact.address ?? '',
                    city: contact.city ?? '',
                    country: contact.country ?? '',
                    tax_id: contact.tax_id ?? '',
                    notes: contact.notes ?? ''
                });
            }
        });
    }, [activeCompany, id]);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!activeCompany)
            return;
        if (isEdit && id) {
            await window.api.contacts.update(activeCompany.id, id, form);
        }
        else {
            await window.api.contacts.create(activeCompany.id, form);
        }
        navigate('/contacts');
    };
    const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
    return (_jsxs("div", { className: "max-w-xl", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900 mb-6", children: isEdit ? t('edit') : t('newContact') }), _jsxs("form", { onSubmit: handleSubmit, className: "card p-6 space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('kind') }), _jsxs("select", { className: "input", value: form.kind, onChange: (e) => set('kind', e.target.value), children: [_jsx("option", { value: "customer", children: t('customer') }), _jsx("option", { value: "vendor", children: t('vendor') }), _jsx("option", { value: "both", children: t('both') })] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('name') }), _jsx("input", { className: "input", value: form.name, onChange: (e) => set('name', e.target.value), required: true, autoFocus: true })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('email') }), _jsx("input", { className: "input", type: "email", value: form.email, onChange: (e) => set('email', e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('phone') }), _jsx("input", { className: "input", value: form.phone, onChange: (e) => set('phone', e.target.value) })] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('address') }), _jsx("input", { className: "input", value: form.address, onChange: (e) => set('address', e.target.value) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "label", children: t('city') }), _jsx("input", { className: "input", value: form.city, onChange: (e) => set('city', e.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('taxId') }), _jsx("input", { className: "input", value: form.tax_id, onChange: (e) => set('tax_id', e.target.value) })] })] }), _jsxs("div", { children: [_jsx("label", { className: "label", children: t('notes') }), _jsx("textarea", { className: "input", rows: 3, value: form.notes, onChange: (e) => set('notes', e.target.value) })] }), _jsxs("div", { className: "flex gap-3 pt-2", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "btn-secondary flex-1", children: t('cancel') }), _jsx("button", { type: "submit", className: "btn-primary flex-1", children: t('save') })] })] })] }));
}
