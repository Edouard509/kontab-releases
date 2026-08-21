import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Routes, Route, Navigate } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Layout from './components/Layout';
import CompanyGate from './pages/CompanyGate';
import Dashboard from './pages/Dashboard';
import Contacts from './pages/Contacts';
import ContactForm from './pages/ContactForm';
import Invoices from './pages/Invoices';
import InvoiceForm from './pages/InvoiceForm';
import InvoiceView from './pages/InvoiceView';
import Expenses from './pages/Expenses';
import ExpenseForm from './pages/ExpenseForm';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import AccountsPage from './pages/Accounts';
export default function App() {
    const { activeCompany, loading } = useApp();
    if (loading) {
        return (_jsx("div", { className: "h-full flex items-center justify-center text-ink-400", children: "Kontab s ap chaje\u2026" }));
    }
    if (!activeCompany) {
        return _jsx(CompanyGate, {});
    }
    return (_jsx(Layout, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(Dashboard, {}) }), _jsx(Route, { path: "/contacts", element: _jsx(Contacts, {}) }), _jsx(Route, { path: "/contacts/new", element: _jsx(ContactForm, {}) }), _jsx(Route, { path: "/contacts/:id/edit", element: _jsx(ContactForm, {}) }), _jsx(Route, { path: "/invoices", element: _jsx(Invoices, {}) }), _jsx(Route, { path: "/invoices/new", element: _jsx(InvoiceForm, {}) }), _jsx(Route, { path: "/invoices/:id/edit", element: _jsx(InvoiceForm, {}) }), _jsx(Route, { path: "/invoices/:id", element: _jsx(InvoiceView, {}) }), _jsx(Route, { path: "/expenses", element: _jsx(Expenses, {}) }), _jsx(Route, { path: "/expenses/new", element: _jsx(ExpenseForm, {}) }), _jsx(Route, { path: "/expenses/:id/edit", element: _jsx(ExpenseForm, {}) }), _jsx(Route, { path: "/reports", element: _jsx(Reports, {}) }), _jsx(Route, { path: "/accounts", element: _jsx(AccountsPage, {}) }), _jsx(Route, { path: "/settings", element: _jsx(Settings, {}) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] }) }));
}
