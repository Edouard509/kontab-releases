import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from './context/AppContext'
import Layout from './components/Layout'
import CompanyGate from './pages/CompanyGate'
import Dashboard from './pages/Dashboard'
import Contacts from './pages/Contacts'
import ContactForm from './pages/ContactForm'
import Invoices from './pages/Invoices'
import InvoiceForm from './pages/InvoiceForm'
import InvoiceView from './pages/InvoiceView'
import Bills from './pages/Bills'
import BillForm from './pages/BillForm'
import BillView from './pages/BillView'
import Expenses from './pages/Expenses'
import ExpenseForm from './pages/ExpenseForm'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import AccountsPage from './pages/Accounts'
import Banking from './pages/Banking'
import MobilePayments from './pages/MobilePayments'
import Employees from './pages/payroll/Employees'
import EmployeeForm from './pages/payroll/EmployeeForm'
import PayrollRuns from './pages/payroll/PayrollRuns'
import PayrollRunForm from './pages/payroll/PayrollRunForm'
import PayrollRunView from './pages/payroll/PayrollRunView'
import DgiDashboard from './pages/dgi/DgiDashboard'

export default function App(): React.JSX.Element {
  const { activeCompany, loading } = useApp()

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-ink-400">
        Kontab s ap chaje…
      </div>
    )
  }

  if (!activeCompany) {
    return <CompanyGate />
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/contacts/new" element={<ContactForm />} />
        <Route path="/contacts/:id/edit" element={<ContactForm />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/invoices/new" element={<InvoiceForm />} />
        <Route path="/invoices/:id/edit" element={<InvoiceForm />} />
        <Route path="/invoices/:id" element={<InvoiceView />} />
        <Route path="/bills" element={<Bills />} />
        <Route path="/bills/new" element={<BillForm />} />
        <Route path="/bills/:id/edit" element={<BillForm />} />
        <Route path="/bills/:id" element={<BillView />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/expenses/new" element={<ExpenseForm />} />
        <Route path="/expenses/:id/edit" element={<ExpenseForm />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/dgi" element={<DgiDashboard />} />
        <Route path="/accounts" element={<AccountsPage />} />
        <Route path="/banking" element={<Banking />} />
        <Route path="/mobile-payments" element={<MobilePayments />} />
        <Route path="/payroll" element={<Employees />} />
        <Route path="/payroll/employees" element={<Employees />} />
        <Route path="/payroll/employees/new" element={<EmployeeForm />} />
        <Route path="/payroll/employees/:id/edit" element={<EmployeeForm />} />
        <Route path="/payroll/runs" element={<PayrollRuns />} />
        <Route path="/payroll/runs/new" element={<PayrollRunForm />} />
        <Route path="/payroll/runs/:id" element={<PayrollRunView />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
