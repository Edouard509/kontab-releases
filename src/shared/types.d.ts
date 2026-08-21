export interface CompanyMeta {
    id: string;
    name: string;
    fileName: string;
    country: string;
    currency: string;
    logoPath?: string;
    createdAt: string;
}
export type AccountType = 'asset' | 'liability' | 'equity' | 'income' | 'expense';
export interface Account {
    id: string;
    code: string;
    name: string;
    type: AccountType;
    subtype: string | null;
    description: string | null;
    is_default: number;
    is_archived: number;
    created_at: string;
}
export type ContactKind = 'customer' | 'vendor' | 'both';
export interface Contact {
    id: string;
    kind: ContactKind;
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
    city: string | null;
    country: string | null;
    tax_id: string | null;
    notes: string | null;
    is_archived: number;
    created_at: string;
}
export interface TaxRate {
    id: string;
    name: string;
    rate: number;
    is_default: number;
    is_archived: number;
}
export type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'void';
export interface InvoiceItem {
    id: string;
    invoice_id: string;
    description: string;
    quantity: number;
    unit_price: number;
    account_id: string | null;
    tax_rate_id: string | null;
    amount: number;
    sort_order: number;
}
export interface Invoice {
    id: string;
    number: string;
    contact_id: string;
    issue_date: string;
    due_date: string | null;
    currency: string;
    exchange_rate: number;
    subtotal: number;
    tax_amount: number;
    total: number;
    amount_paid: number;
    status: InvoiceStatus;
    notes: string | null;
    terms: string | null;
    created_at: string;
    updated_at: string;
}
export interface InvoiceWithItems extends Invoice {
    items: InvoiceItem[];
    contact?: Contact;
    payments?: Payment[];
}
export type PaymentMethod = 'cash' | 'check' | 'transfer' | 'card' | 'mobile' | 'other';
export interface Payment {
    id: string;
    invoice_id: string | null;
    contact_id: string | null;
    date: string;
    amount: number;
    currency: string;
    exchange_rate: number;
    method: PaymentMethod;
    reference: string | null;
    notes: string | null;
    created_at: string;
}
export interface Expense {
    id: string;
    date: string;
    vendor_id: string | null;
    account_id: string | null;
    description: string | null;
    amount: number;
    tax_amount: number;
    currency: string;
    exchange_rate: number;
    payment_method: PaymentMethod;
    reference: string | null;
    status: 'unpaid' | 'paid';
    created_at: string;
}
export interface CompanySettings {
    base_currency: string;
    second_currency: string;
    exchange_rate: string;
    language: 'fr' | 'en' | 'ht';
    invoice_prefix: string;
    next_invoice_number: string;
    fiscal_year_start_month: string;
    tax_enabled: string;
    company_name?: string;
    company_address?: string;
    company_phone?: string;
    company_email?: string;
    company_tax_id?: string;
    logo_path?: string;
    [key: string]: string | undefined;
}
export interface ProfitAndLoss {
    income: {
        account: Account;
        total: number;
    }[];
    expense: {
        account: Account;
        total: number;
    }[];
    totalIncome: number;
    totalExpense: number;
    netIncome: number;
    periodStart: string;
    periodEnd: string;
}
export interface BalanceSheet {
    assets: {
        account: Account;
        total: number;
    }[];
    liabilities: {
        account: Account;
        total: number;
    }[];
    equity: {
        account: Account;
        total: number;
    }[];
    totalAssets: number;
    totalLiabilities: number;
    totalEquity: number;
    asOf: string;
}
export interface ARAgingRow {
    contact: Contact;
    current: number;
    days30: number;
    days60: number;
    days90plus: number;
    total: number;
}
export interface DashboardSummary {
    totalReceivable: number;
    totalOverdue: number;
    revenueThisMonth: number;
    expensesThisMonth: number;
    cashPosition: number;
    recentInvoices: Invoice[];
}
