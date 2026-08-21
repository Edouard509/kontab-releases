import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { NavLink } from 'react-router-dom';
import { useApp } from '../context/AppContext';
const navItems = [
    { to: '/', key: 'dashboard', icon: '📊' },
    { to: '/invoices', key: 'invoices', icon: '🧾' },
    { to: '/contacts', key: 'contacts', icon: '👥' },
    { to: '/expenses', key: 'expenses', icon: '💸' },
    { to: '/reports', key: 'reports', icon: '📈' },
    { to: '/accounts', key: 'accounts', icon: '📚' },
    { to: '/settings', key: 'settings', icon: '⚙️' }
];
export default function Layout({ children }) {
    const { t, activeCompany, settings, clearActiveCompany } = useApp();
    return (_jsxs("div", { className: "h-full flex", children: [_jsxs("aside", { className: "w-60 bg-ink-950 text-white flex flex-col shrink-0", children: [_jsxs("div", { className: "px-5 py-5 border-b border-white/10", children: [_jsx("div", { className: "text-xl font-bold text-brand-400", children: t('appName') }), _jsx("div", { className: "text-xs text-ink-300 mt-0.5 truncate", children: settings?.company_name || activeCompany?.name })] }), _jsx("nav", { className: "flex-1 py-3 px-2 space-y-1", children: navItems.map((item) => (_jsxs(NavLink, { to: item.to, end: item.to === '/', className: ({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
                                ? 'bg-brand-700 text-white'
                                : 'text-ink-200 hover:bg-white/5 hover:text-white'}`, children: [_jsx("span", { children: item.icon }), _jsx("span", { children: t(item.key) })] }, item.to))) }), _jsx("div", { className: "px-2 pb-4", children: _jsxs("button", { onClick: clearActiveCompany, className: "w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-ink-300 hover:bg-white/5", children: [t('switchCompany'), " \u2192"] }) })] }), _jsx("main", { className: "flex-1 overflow-y-auto", children: _jsx("div", { className: "max-w-6xl mx-auto p-8", children: children }) })] }));
}
