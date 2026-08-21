-- Kontab company database schema

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('asset','liability','equity','income','expense')),
  subtype TEXT,
  description TEXT,
  is_default INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('customer','vendor','both')),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  country TEXT,
  tax_id TEXT,
  notes TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tax_rates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rate REAL NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL,
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  issue_date TEXT NOT NULL,
  due_date TEXT,
  currency TEXT NOT NULL DEFAULT 'HTG',
  exchange_rate REAL NOT NULL DEFAULT 1,
  subtotal REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  amount_paid REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','partial','paid','overdue','void')),
  notes TEXT,
  terms TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id TEXT PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity REAL NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL DEFAULT 0,
  account_id TEXT REFERENCES accounts(id),
  tax_rate_id TEXT REFERENCES tax_rates(id),
  amount REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  invoice_id TEXT REFERENCES invoices(id),
  contact_id TEXT REFERENCES contacts(id),
  date TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'HTG',
  exchange_rate REAL NOT NULL DEFAULT 1,
  method TEXT NOT NULL DEFAULT 'cash' CHECK (method IN ('cash','check','transfer','card','mobile','other')),
  reference TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  vendor_id TEXT REFERENCES contacts(id),
  account_id TEXT REFERENCES accounts(id),
  description TEXT,
  amount REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'HTG',
  exchange_rate REAL NOT NULL DEFAULT 1,
  payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash','check','transfer','card','mobile','other')),
  reference TEXT,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('unpaid','paid')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_invoices_contact ON invoices(contact_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_expenses_vendor ON expenses(vendor_id);

-- ============================================================================
-- Phase 2 additions: General Ledger, multi-currency, vendor bills, mobile
-- payments (MonCash/Natcash), DGI tax, payroll.
--
-- All CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS, same as above,
-- because schema.sql re-runs via db.exec() on every openCompanyDb() call
-- (see src/main/db/company.ts) with no separate migration runner. No ALTER
-- TABLE anywhere in this file for that reason — existing tables (accounts,
-- invoices, contacts, ...) are referenced by id but never altered. Companies
-- already created under v1.0.0 just gain these tables empty on next open.
-- ============================================================================

-- ---- Currencies & exchange rate history ----------------------------------
-- Replaces the single static `exchange_rate` setting with a dated history,
-- so FX gain/loss can be computed by comparing the rate at transaction time
-- vs. the rate at settlement time, and so reports can be run "as of" a date.

CREATE TABLE IF NOT EXISTS currencies (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  symbol TEXT NOT NULL,
  is_base INTEGER NOT NULL DEFAULT 0,
  decimals INTEGER NOT NULL DEFAULT 2
);

CREATE TABLE IF NOT EXISTS exchange_rates (
  id TEXT PRIMARY KEY,
  rate_date TEXT NOT NULL,
  from_currency TEXT NOT NULL REFERENCES currencies(code),
  to_currency TEXT NOT NULL REFERENCES currencies(code),
  rate REAL NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'brh', 'api')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (rate_date, from_currency, to_currency)
);

-- ---- General Ledger (double-entry core) -----------------------------------
-- Every posting module (invoices, bills, payroll, mobile payments, FX
-- revaluation) writes here through one posting service (Phase 5) rather than
-- each owning its own ad-hoc ledger logic. journal_entries.source_type +
-- source_id point back at the document that caused the entry; it's a
-- polymorphic reference (no FK) because one invoice can cause many entries
-- over its life (issue, partial payments, void/reversal).
--
-- Balance (sum(debit_base) = sum(credit_base) per entry) is enforced by the
-- posting service in one transaction, not by a DB trigger — SQLite triggers
-- can't see "the rest of this multi-row INSERT" mid-transaction, and this is
-- the same tradeoff every double-entry system built on SQLite/Postgres makes.

CREATE TABLE IF NOT EXISTS journal_entries (
  id TEXT PRIMARY KEY,
  entry_date TEXT NOT NULL,
  memo TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN (
    'invoice', 'payment', 'bill', 'bill_payment', 'expense',
    'payroll_run', 'fx_revaluation', 'mobile_payment', 'manual', 'opening_balance'
  )),
  source_id TEXT,
  is_reversal_of TEXT REFERENCES journal_entries(id),
  posted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS journal_lines (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL REFERENCES accounts(id),
  contact_id TEXT REFERENCES contacts(id),
  currency TEXT NOT NULL REFERENCES currencies(code),
  exchange_rate REAL NOT NULL DEFAULT 1,
  debit REAL NOT NULL DEFAULT 0,
  credit REAL NOT NULL DEFAULT 0,
  debit_base REAL NOT NULL DEFAULT 0,
  credit_base REAL NOT NULL DEFAULT 0,
  memo TEXT,
  line_order INTEGER NOT NULL DEFAULT 0,
  CHECK (debit >= 0 AND credit >= 0),
  CHECK (NOT (debit > 0 AND credit > 0))
);

-- ---- System account role registry ------------------------------------------
-- Business logic (Phase 4/5) looks up "the TCA payable account" or "the
-- MonCash clearing account" by role, never by a hardcoded id, so a company
-- can remap its own chart of accounts in Settings without a code change.
-- Seeded in seed.ts against the default chart's `subtype` values.

CREATE TABLE IF NOT EXISTS system_account_links (
  role TEXT PRIMARY KEY CHECK (role IN (
    'accounts_receivable', 'accounts_payable',
    'cash', 'bank_htg', 'bank_usd',
    'tca_collected',
    'ona_employee_payable', 'ona_employer_expense',
    'ofatma_payable', 'ofatma_employer_expense',
    'iri_withholding_payable', 'acompte_payable',
    'moncash_clearing', 'natcash_clearing',
    'fx_gain', 'fx_loss',
    'retained_earnings'
  )),
  account_id TEXT NOT NULL REFERENCES accounts(id)
);

-- ---- Vendor bills (accounts payable) ---------------------------------------
-- Mirrors invoices/invoice_items structurally. Kept separate from the
-- existing `expenses` table on purpose: expenses is for an unbilled cash-out
-- ("Write Check"-style), bills is a formal AP document with its own due date
-- and partial-payment tracking ("Enter Bills"-style) — same distinction
-- QuickBooks Desktop makes between those two workflows.

CREATE TABLE IF NOT EXISTS bills (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL,
  vendor_id TEXT NOT NULL REFERENCES contacts(id),
  bill_date TEXT NOT NULL,
  due_date TEXT,
  currency TEXT NOT NULL DEFAULT 'HTG' REFERENCES currencies(code),
  exchange_rate REAL NOT NULL DEFAULT 1,
  subtotal REAL NOT NULL DEFAULT 0,
  tax_amount REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  amount_paid REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'partial', 'paid', 'overdue', 'void')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bill_items (
  id TEXT PRIMARY KEY,
  bill_id TEXT NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity REAL NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL DEFAULT 0,
  account_id TEXT REFERENCES accounts(id),
  tax_rate_id TEXT REFERENCES tax_rates(id),
  amount REAL NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS bill_payments (
  id TEXT PRIMARY KEY,
  bill_id TEXT NOT NULL REFERENCES bills(id),
  date TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'HTG' REFERENCES currencies(code),
  exchange_rate REAL NOT NULL DEFAULT 1,
  method TEXT NOT NULL DEFAULT 'cash' CHECK (method IN ('cash', 'check', 'transfer', 'card', 'mobile', 'other')),
  reference TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---- Mobile payments (MonCash / Natcash) -----------------------------------
-- raw_response and the separate webhook-event log exist for one reason:
-- webhook delivery is at-least-once, never exactly-once. Phase 4's handler
-- must check "have I already posted order_id X" via this table before
-- touching the ledger, or a provider retry double-posts a payment.

CREATE TABLE IF NOT EXISTS mobile_payment_transactions (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('moncash', 'natcash')),
  invoice_id TEXT REFERENCES invoices(id),
  provider_transaction_id TEXT,
  order_id TEXT NOT NULL,
  phone_number TEXT,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'HTG' REFERENCES currencies(code),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'expired', 'cancelled')),
  qr_payload TEXT,
  raw_response TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT,
  UNIQUE (provider, order_id)
);

CREATE TABLE IF NOT EXISTS mobile_payment_webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('moncash', 'natcash')),
  transaction_id TEXT REFERENCES mobile_payment_transactions(id),
  signature_valid INTEGER NOT NULL DEFAULT 0,
  payload TEXT NOT NULL,
  processed_at TEXT,
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---- DGI tax --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS dgi_declarations (
  id TEXT PRIMARY KEY,
  period_year INTEGER NOT NULL,
  period_month INTEGER NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'finalized', 'submitted')),
  total_sales_htg REAL NOT NULL DEFAULT 0,
  tca_collected_htg REAL NOT NULL DEFAULT 0,
  tca_deductible_htg REAL NOT NULL DEFAULT 0,
  tca_due_htg REAL NOT NULL DEFAULT 0,
  generated_at TEXT,
  submitted_at TEXT,
  export_path TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (period_year, period_month)
);

-- Acompte provisionnel (advance income tax) and retenue à la source
-- (withholding on payments to vendors) both land here, distinguished by
-- `kind`. source_type/source_id point at the invoice or bill that triggered
-- the withholding.

CREATE TABLE IF NOT EXISTS withholding_entries (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('acompte_provisionnel', 'retenue_source')),
  contact_id TEXT NOT NULL REFERENCES contacts(id),
  source_type TEXT NOT NULL CHECK (source_type IN ('invoice', 'bill')),
  source_id TEXT NOT NULL,
  period_year INTEGER NOT NULL,
  period_month INTEGER NOT NULL CHECK (period_month BETWEEN 1 AND 12),
  base_amount_htg REAL NOT NULL,
  rate REAL NOT NULL,
  withheld_amount_htg REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---- Payroll (Haiti Labor Code: IRI, ONA, OFATMA) ---------------------------
-- No UNIQUE(period_year, period_month) on payroll_runs: pay_frequency is
-- per-employee (monthly/biweekly/weekly), so more than one run can legitimately
-- fall in the same month. pay_date is the real identity of a run.

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  nif TEXT,
  cin TEXT,
  hire_date TEXT,
  termination_date TEXT,
  base_salary_htg REAL NOT NULL DEFAULT 0,
  pay_frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (pay_frequency IN ('monthly', 'biweekly', 'weekly')),
  ofatma_risk_category TEXT NOT NULL DEFAULT 'low' CHECK (ofatma_risk_category IN ('low', 'medium', 'high')),
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- IRI brackets kept as data, not hardcoded logic, because DGI revises them
-- by decree; effective_date lets a payroll run always use the bracket set
-- that was in force on its pay_date, and keeps prior runs reproducible.

CREATE TABLE IF NOT EXISTS iri_tax_brackets (
  id TEXT PRIMARY KEY,
  effective_date TEXT NOT NULL,
  bracket_order INTEGER NOT NULL,
  annual_min_htg REAL NOT NULL,
  annual_max_htg REAL,
  rate REAL NOT NULL
);

-- OFATMA's 2-6% employer rate is set by risk category, same "data not
-- hardcoded logic" reasoning as the IRI brackets above.
CREATE TABLE IF NOT EXISTS ofatma_risk_rates (
  risk_category TEXT PRIMARY KEY CHECK (risk_category IN ('low', 'medium', 'high')),
  rate REAL NOT NULL,
  effective_date TEXT NOT NULL DEFAULT (date('now'))
);

CREATE TABLE IF NOT EXISTS payroll_runs (
  id TEXT PRIMARY KEY,
  pay_date TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'finalized', 'paid')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payroll_lines (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES payroll_runs(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id),
  gross_salary_htg REAL NOT NULL DEFAULT 0,
  iri_withheld_htg REAL NOT NULL DEFAULT 0,
  ona_employee_htg REAL NOT NULL DEFAULT 0,
  ona_employer_htg REAL NOT NULL DEFAULT 0,
  ofatma_employer_htg REAL NOT NULL DEFAULT 0,
  other_deductions_htg REAL NOT NULL DEFAULT 0,
  net_pay_htg REAL NOT NULL DEFAULT 0
);

-- ---- Indexes ----------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_exchange_rates_date ON exchange_rates(rate_date);
CREATE INDEX IF NOT EXISTS idx_journal_lines_entry ON journal_lines(entry_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON journal_lines(account_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_contact ON journal_lines(contact_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_source ON journal_entries(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_bills_vendor ON bills(vendor_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill ON bill_items(bill_id);
CREATE INDEX IF NOT EXISTS idx_bill_payments_bill ON bill_payments(bill_id);
CREATE INDEX IF NOT EXISTS idx_mobile_tx_invoice ON mobile_payment_transactions(invoice_id);
CREATE INDEX IF NOT EXISTS idx_mobile_webhook_tx ON mobile_payment_webhook_events(transaction_id);
CREATE INDEX IF NOT EXISTS idx_withholding_contact ON withholding_entries(contact_id);
CREATE INDEX IF NOT EXISTS idx_withholding_source ON withholding_entries(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_payroll_lines_run ON payroll_lines(run_id);
CREATE INDEX IF NOT EXISTS idx_payroll_lines_employee ON payroll_lines(employee_id);
