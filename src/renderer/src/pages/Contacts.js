import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
export default function Contacts() {
    const { activeCompany, t } = useApp();
    const [contacts, setContacts] = useState([]);
    const [filter, setFilter] = useState('');
    const load = async () => {
        if (!activeCompany)
            return;
        const list = (await window.api.contacts.list(activeCompany.id));
        setContacts(list);
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeCompany]);
    const filtered = contacts.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));
    const handleArchive = async (id) => {
        if (!activeCompany)
            return;
        if (!confirm(t('confirmDelete')))
            return;
        await window.api.contacts.archive(activeCompany.id, id);
        load();
    };
    return (_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h1", { className: "text-2xl font-bold text-ink-900", children: t('contacts') }), _jsxs(Link, { to: "/contacts/new", className: "btn-primary", children: ["+ ", t('newContact')] })] }), _jsx("input", { className: "input mb-4 max-w-xs", placeholder: t('searchPlaceholder'), value: filter, onChange: (e) => setFilter(e.target.value) }), _jsx("div", { className: "card overflow-hidden", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { className: "bg-ink-50 text-ink-500 text-xs uppercase", children: _jsxs("tr", { children: [_jsx("th", { className: "text-left px-4 py-3", children: t('name') }), _jsx("th", { className: "text-left px-4 py-3", children: t('kind') }), _jsx("th", { className: "text-left px-4 py-3", children: t('email') }), _jsx("th", { className: "text-left px-4 py-3", children: t('phone') }), _jsx("th", { className: "text-right px-4 py-3", children: t('actions') })] }) }), _jsxs("tbody", { children: [filtered.length === 0 && (_jsx("tr", { children: _jsx("td", { colSpan: 5, className: "text-center py-8 text-ink-400", children: t('noData') }) })), filtered.map((c) => (_jsxs("tr", { className: "border-t border-ink-100 hover:bg-ink-50", children: [_jsx("td", { className: "px-4 py-3 font-medium text-ink-800", children: c.name }), _jsx("td", { className: "px-4 py-3 text-ink-500", children: t(c.kind) }), _jsx("td", { className: "px-4 py-3 text-ink-500", children: c.email }), _jsx("td", { className: "px-4 py-3 text-ink-500", children: c.phone }), _jsxs("td", { className: "px-4 py-3 text-right space-x-3", children: [_jsx(Link, { to: `/contacts/${c.id}/edit`, className: "text-brand-600 hover:underline", children: t('edit') }), _jsx("button", { onClick: () => handleArchive(c.id), className: "text-red-500 hover:underline", children: t('archive') })] })] }, c.id)))] })] }) })] }));
}
