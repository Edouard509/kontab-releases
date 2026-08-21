export interface CompanyMeta {
  id: string
  name: string
  fileName: string
  country: string
  currency: string
  logoPath?: string
  createdAt: string
}

export type AccountType = 'asset' | 'liability' | 'equity' | 'income' | 'expense'

export interface Account {
  id: string
  code: string
  name: string
  type: AccountType
  subtype: string | null
  description: string | null
  is_default: number
  is_archived: number
  created_at: string
}

export type ContactKind = 'customer' | 'vendor' | 'both'

export interface Contact {
  id: string
  kind: ContactKind
  name: string
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  country: string | null
  tax_id: string | null
  notes: string | null
  is_archived: number
  created_at: string
}

export interface TaxRate {
  id: string
  name: string
  rate: number
  is_default: number
  is_archived: number
}

export type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'void'

export interface InvoiceItem {
  id: string
  invoice_id: string
  description: string
  quantity: number
  unit_price: number
  account_id: string | null
  tax_rate_id: string | null
  amount: number
  sort_order: number
}

export interface Invoice {
  id: string
  number: string
  contact_id: string
  issue_date: string
  due_date: string | null
  currency: string
  exchange_rate: number
  subtotal: number
  tax_amount: number
  total: number
  amount_paid: number
  status: InvoiceStatus
  notes: string | null
  terms: string | null
  created_at: string
  updated_at: string
}

export interface InvoiceWithItems extends Invoice {
  items: InvoiceItem[]
  contact?: Contact
  payments?: Payment[]
}

export type PaymentMethod = 'cash' | 'check' | 'transfer' | 'card' | 'mobile' | 'other'

export interface Payment {
  id: string
  invoice_id: string | null
  contact_id: string | null
  date: string
  amount: number
  currency: string
  exchange_rate: number
  method: PaymentMethod
  reference: string | null
  notes: string | null
  created_at: string
}

export interface Expense {
  id: string
  date: string
  vendor_id: string | null
  account_id: string | null
  description: string | null
  amount: number
  tax_amount: number
  currency: string
  exchange_rate: number
  payment_method: PaymentMethod
  reference: string | null
  status: 'unpaid' | 'paid'
  created_at: string
}

export interface CompanySettings {
  base_currency: string
  second_currency: string
  exchange_rate: string
  language: 'fr' | 'en' | 'ht'
  invoice_prefix: string
  next_invoice_number: string
  fiscal_year_start_month: string
  tax_enabled: string
  company_name?: string
  company_address?: string
  company_phone?: string
  company_email?: string
  company_tax_id?: string
  logo_path?: string
  moncash_client_id?: string
  moncash_client_secret?: string
  natcash_client_id?: string
  natcash_client_secret?: string
  [key: string]: string | undefined
}

export interface ProfitAndLoss {
  income: { account: Account; total: number }[]
  expense: { account: Account; total: number }[]
  totalIncome: number
  totalExpense: number
  netIncome: number
  periodStart: string
  periodEnd: string
}

export interface BalanceSheet {
  assets: { account: Account; total: number }[]
  liabilities: { account: Account; total: number }[]
  equity: { account: Account; total: number }[]
  totalAssets: number
  totalLiabilities: number
  totalEquity: number
  asOf: string
}

export interface ARAgingRow {
  contact: Contact
  current: number
  days30: number
  days60: number
  days90plus: number
  total: number
}

export interface DashboardSummary {
  totalReceivable: number
  totalOverdue: number
  revenueThisMonth: number
  expensesThisMonth: number
  cashPosition: number
  recentInvoices: Invoice[]
}

// ============================================================================
// Phase 2: General Ledger, multi-currency, vendor bills, mobile payments,
// DGI tax, payroll. See src/main/db/schema.sql for the source of truth.
// ============================================================================

export interface Currency {
  code: string
  name: string
  symbol: string
  is_base: number
  decimals: number
}

export type ExchangeRateSource = 'manual' | 'brh' | 'api'

export interface ExchangeRate {
  id: string
  rate_date: string
  from_currency: string
  to_currency: string
  rate: number
  source: ExchangeRateSource
  created_at: string
}

export type JournalSourceType =
  | 'invoice'
  | 'payment'
  | 'bill'
  | 'bill_payment'
  | 'expense'
  | 'payroll_run'
  | 'fx_revaluation'
  | 'mobile_payment'
  | 'manual'
  | 'opening_balance'

export interface JournalEntry {
  id: string
  entry_date: string
  memo: string | null
  source_type: JournalSourceType
  source_id: string | null
  is_reversal_of: string | null
  posted_at: string
}

export interface JournalLine {
  id: string
  entry_id: string
  account_id: string
  contact_id: string | null
  currency: string
  exchange_rate: number
  debit: number
  credit: number
  debit_base: number
  credit_base: number
  memo: string | null
  line_order: number
}

export interface JournalEntryWithLines extends JournalEntry {
  lines: JournalLine[]
}

// What reports:journal actually returns - each line pre-joined with the
// account/contact names the Journal viewer needs, so it doesn't have to
// separately fetch and cross-reference the accounts/contacts lists itself.
export interface JournalLineRow extends JournalLine {
  account_name: string
  account_code: string
  contact_name: string | null
}

export interface JournalEntryRow extends JournalEntry {
  lines: JournalLineRow[]
}

export interface TrialBalanceRow {
  account: Account
  debit: number
  credit: number
}

export interface TrialBalance {
  rows: TrialBalanceRow[]
  totalDebit: number
  totalCredit: number
  asOf: string
}

export interface AccountRegisterRow {
  entry_date: string
  entry_memo: string | null
  source_type: string
  contact_name: string | null
  currency: string
  debit: number
  credit: number
  debit_base: number
  credit_base: number
  runningBalance: number
}

export interface AccountRegister {
  account: Account
  rows: AccountRegisterRow[]
  balance: number
}

// Keys must match the CHECK(role IN (...)) list in schema.sql exactly.
export type SystemAccountRole =
  | 'accounts_receivable'
  | 'accounts_payable'
  | 'cash'
  | 'bank_htg'
  | 'bank_usd'
  | 'tca_collected'
  | 'ona_employee_payable'
  | 'ona_employer_expense'
  | 'ofatma_payable'
  | 'ofatma_employer_expense'
  | 'iri_withholding_payable'
  | 'acompte_payable'
  | 'moncash_clearing'
  | 'natcash_clearing'
  | 'fx_gain'
  | 'fx_loss'
  | 'retained_earnings'

export interface SystemAccountLink {
  role: SystemAccountRole
  account_id: string
}

export type BillStatus = 'draft' | 'open' | 'partial' | 'paid' | 'overdue' | 'void'

export interface BillItem {
  id: string
  bill_id: string
  description: string
  quantity: number
  unit_price: number
  account_id: string | null
  tax_rate_id: string | null
  amount: number
  sort_order: number
}

export interface Bill {
  id: string
  number: string
  vendor_id: string
  bill_date: string
  due_date: string | null
  currency: string
  exchange_rate: number
  subtotal: number
  tax_amount: number
  total: number
  amount_paid: number
  status: BillStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface BillWithItems extends Bill {
  items: BillItem[]
  vendor?: Contact
  payments?: BillPayment[]
}

export interface BillPayment {
  id: string
  bill_id: string
  date: string
  amount: number
  currency: string
  exchange_rate: number
  method: PaymentMethod
  reference: string | null
  created_at: string
}

export type MobilePaymentProvider = 'moncash' | 'natcash'
export type MobilePaymentStatus = 'pending' | 'completed' | 'failed' | 'expired' | 'cancelled'

export interface MobilePaymentTransaction {
  id: string
  provider: MobilePaymentProvider
  invoice_id: string | null
  provider_transaction_id: string | null
  order_id: string
  phone_number: string | null
  amount: number
  currency: string
  status: MobilePaymentStatus
  qr_payload: string | null
  raw_response: string | null
  created_at: string
  completed_at: string | null
}

export interface MobilePaymentWebhookEvent {
  id: string
  provider: MobilePaymentProvider
  transaction_id: string | null
  signature_valid: number
  payload: string
  processed_at: string | null
  received_at: string
}

export type DgiDeclarationStatus = 'draft' | 'finalized' | 'submitted'

export interface DgiDeclaration {
  id: string
  period_year: number
  period_month: number
  status: DgiDeclarationStatus
  total_sales_htg: number
  tca_collected_htg: number
  tca_deductible_htg: number
  tca_due_htg: number
  generated_at: string | null
  submitted_at: string | null
  export_path: string | null
  created_at: string
}

export type WithholdingKind = 'acompte_provisionnel' | 'retenue_source'

export interface WithholdingEntry {
  id: string
  kind: WithholdingKind
  contact_id: string
  source_type: 'invoice' | 'bill'
  source_id: string
  period_year: number
  period_month: number
  base_amount_htg: number
  rate: number
  withheld_amount_htg: number
  created_at: string
}

export type OfatmaRiskCategory = 'low' | 'medium' | 'high'
export type PayFrequency = 'monthly' | 'biweekly' | 'weekly'

export interface Employee {
  id: string
  first_name: string
  last_name: string
  nif: string | null
  cin: string | null
  hire_date: string | null
  termination_date: string | null
  base_salary_htg: number
  pay_frequency: PayFrequency
  ofatma_risk_category: OfatmaRiskCategory
  is_archived: number
  created_at: string
}

export interface IriTaxBracket {
  id: string
  effective_date: string
  bracket_order: number
  annual_min_htg: number
  annual_max_htg: number | null
  rate: number
}

export interface OfatmaRiskRate {
  risk_category: OfatmaRiskCategory
  rate: number
  effective_date: string
}

export type PayrollRunStatus = 'draft' | 'finalized' | 'paid'

export interface PayrollRun {
  id: string
  pay_date: string
  period_start: string
  period_end: string
  status: PayrollRunStatus
  created_at: string
}

export interface PayrollLine {
  id: string
  run_id: string
  employee_id: string
  gross_salary_htg: number
  iri_withheld_htg: number
  ona_employee_htg: number
  ona_employer_htg: number
  ofatma_employer_htg: number
  other_deductions_htg: number
  net_pay_htg: number
}

export interface PayrollRunWithLines extends PayrollRun {
  lines: (PayrollLine & { employee?: Employee })[]
}

// Computed live by dgiTax:monthlySummary (src/main/ipc/dgiTax.ts) - not a
// row shape, doesn't persist to dgi_declarations. See that handler's
// comment for why.
export interface DgiMonthlySummary {
  periodYear: number
  periodMonth: number
  periodStart: string
  periodEnd: string
  totalSalesHtg: number
  tcaCollectedHtg: number
  tcaDeductibleHtg: number
  tcaDueHtg: number
}
