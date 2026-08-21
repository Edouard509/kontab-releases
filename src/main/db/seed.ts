import type Database from 'better-sqlite3'
import { randomUUID } from 'crypto'

// Default chart of accounts, modeled on common small-business practice in Haiti
// (compatible with general OHADA-influenced bookkeeping used across the region).
const DEFAULT_ACCOUNTS: Array<{
  code: string
  name: string
  type: 'asset' | 'liability' | 'equity' | 'income' | 'expense'
  subtype: string
}> = [
  { code: '1000', name: 'Kès (Caisse)', type: 'asset', subtype: 'cash' },
  // 'bank' -> 'bank_htg'/'bank_usd': these two used to share subtype 'bank',
  // which was ambiguous for system_account_links (needs to know *which* bank
  // account is the HTG one vs. the USD one for FX/mobile-payment sweeps).
  { code: '1010', name: 'Bank - Kont Kouran', type: 'asset', subtype: 'bank_htg' },
  { code: '1020', name: 'Bank - Kont Dola (USD)', type: 'asset', subtype: 'bank_usd' },
  { code: '1030', name: 'MonCash - Kont Klirans', type: 'asset', subtype: 'moncash_clearing' },
  { code: '1040', name: 'Natcash - Kont Klirans', type: 'asset', subtype: 'natcash_clearing' },
  { code: '1100', name: 'Kont Kliyan (Comptes clients)', type: 'asset', subtype: 'accounts_receivable' },
  { code: '1200', name: 'Envantè / Stòk', type: 'asset', subtype: 'inventory' },
  { code: '1500', name: 'Ekipman ak Materyèl', type: 'asset', subtype: 'fixed_asset' },
  { code: '2000', name: 'Kont Founisè (Comptes fournisseurs)', type: 'liability', subtype: 'accounts_payable' },
  { code: '2100', name: 'Taks pou Peye (TCA)', type: 'liability', subtype: 'tca_collected' },
  { code: '2110', name: 'ONA Anplwaye - Peye', type: 'liability', subtype: 'ona_employee_payable' },
  { code: '2120', name: 'OFATMA - Peye', type: 'liability', subtype: 'ofatma_payable' },
  { code: '2130', name: 'IRI Prelve nan Sous - Peye', type: 'liability', subtype: 'iri_withholding_payable' },
  { code: '2140', name: 'Akont Pwovizyonèl - Peye', type: 'liability', subtype: 'acompte_payable' },
  { code: '2200', name: 'Prè / Dèt', type: 'liability', subtype: 'loan' },
  { code: '3000', name: 'Kapital Mèt Antrepriz', type: 'equity', subtype: 'owner_equity' },
  { code: '3100', name: 'Rezilta Egzèsis (Bénéfices non distribués)', type: 'equity', subtype: 'retained_earnings' },
  { code: '4000', name: 'Vant / Revni Sèvis', type: 'income', subtype: 'sales' },
  { code: '4100', name: 'Lòt Revni', type: 'income', subtype: 'other_income' },
  { code: '4200', name: 'Genyen sou Chanj Lajan (Gain de change)', type: 'income', subtype: 'fx_gain' },
  { code: '5000', name: 'Achte Machandiz', type: 'expense', subtype: 'cost_of_goods' },
  { code: '6000', name: 'Salè ak Benefis Anplwaye', type: 'expense', subtype: 'payroll' },
  { code: '6010', name: 'Kontribisyon ONA (Anplwayè)', type: 'expense', subtype: 'ona_employer_expense' },
  { code: '6020', name: 'Kontribisyon OFATMA (Anplwayè)', type: 'expense', subtype: 'ofatma_employer_expense' },
  { code: '6100', name: 'Lwaye', type: 'expense', subtype: 'rent' },
  { code: '6200', name: 'Elektrisite / Kouran', type: 'expense', subtype: 'utilities' },
  { code: '6300', name: 'Kominikasyon (Telefòn/Entènèt)', type: 'expense', subtype: 'communications' },
  { code: '6400', name: 'Transpò', type: 'expense', subtype: 'transport' },
  { code: '6500', name: 'Founiti Biwo', type: 'expense', subtype: 'supplies' },
  { code: '6600', name: 'Piblisite ak Maketing', type: 'expense', subtype: 'marketing' },
  { code: '6700', name: 'Frè Bankè', type: 'expense', subtype: 'bank_fees' },
  { code: '6900', name: 'Lòt Depans', type: 'expense', subtype: 'other_expense' },
  { code: '6950', name: 'Pèt sou Chanj Lajan (Perte de change)', type: 'expense', subtype: 'fx_loss' }
]

// Role -> account subtype. Drives system_account_links seeding below so
// Phase 4/5 business logic looks accounts up by role, never by hardcoded id.
const SYSTEM_ACCOUNT_ROLES: Record<string, string> = {
  accounts_receivable: 'accounts_receivable',
  accounts_payable: 'accounts_payable',
  cash: 'cash',
  bank_htg: 'bank_htg',
  bank_usd: 'bank_usd',
  tca_collected: 'tca_collected',
  ona_employee_payable: 'ona_employee_payable',
  ona_employer_expense: 'ona_employer_expense',
  ofatma_payable: 'ofatma_payable',
  ofatma_employer_expense: 'ofatma_employer_expense',
  iri_withholding_payable: 'iri_withholding_payable',
  acompte_payable: 'acompte_payable',
  moncash_clearing: 'moncash_clearing',
  natcash_clearing: 'natcash_clearing',
  fx_gain: 'fx_gain',
  fx_loss: 'fx_loss',
  retained_earnings: 'retained_earnings'
}

// PLACEHOLDER FIGURES — DO NOT USE AS-IS FOR REAL PAYROLL.
// Loosely modeled on the historically-cited IRI bracket structure, but tax
// thresholds move with DGI decrees and Haiti's high inflation years have
// likely shifted these since whatever source this pattern traces back to.
// This table exists so Phase 5's calculation engine reads brackets as data
// (with effective_date, so old payroll runs stay reproducible) instead of
// hardcoding numbers in code — the actual values must be confirmed against
// the current DGI arrêté before this is used for a real employee's pay.
const IRI_BRACKETS_PLACEHOLDER = [
  { order: 1, min: 0, max: 60000, rate: 0 },
  { order: 2, min: 60000, max: 240000, rate: 0.1 },
  { order: 3, min: 240000, max: 480000, rate: 0.15 },
  { order: 4, min: 480000, max: 1000000, rate: 0.25 },
  { order: 5, min: 1000000, max: null, rate: 0.3 }
]

// ONA is well-established, long-standing statutory law: 6% employee / 6%
// employer, both computed on gross salary. Not a placeholder.
export const ONA_EMPLOYEE_RATE = 0.06
export const ONA_EMPLOYER_RATE = 0.06

// PLACEHOLDER FIGURES — the 2%/4%/6% low/medium/high split is a reasonable
// guess at where OFATMA's documented 2-6% employer range lands per category,
// not a confirmed mapping. Confirm against current OFATMA schedule before
// using in a real payroll run.
const OFATMA_RATES_PLACEHOLDER = [
  { category: 'low', rate: 0.02 },
  { category: 'medium', rate: 0.04 },
  { category: 'high', rate: 0.06 }
]

export function seedCompanyDatabase(db: Database.Database): void {
  const insertAccount = db.prepare(
    `INSERT INTO accounts (id, code, name, type, subtype, is_default) VALUES (?, ?, ?, ?, ?, 1)`
  )
  const countAccounts = db.prepare('SELECT COUNT(*) as c FROM accounts').get() as { c: number }
  if (countAccounts.c === 0) {
    const insertMany = db.transaction((rows: typeof DEFAULT_ACCOUNTS) => {
      for (const row of rows) {
        insertAccount.run(randomUUID(), row.code, row.name, row.type, row.subtype)
      }
    })
    insertMany(DEFAULT_ACCOUNTS)
  }

  const countTax = db.prepare('SELECT COUNT(*) as c FROM tax_rates').get() as { c: number }
  if (countTax.c === 0) {
    db.prepare(
      `INSERT INTO tax_rates (id, name, rate, is_default) VALUES (?, ?, ?, 1)`
    ).run(randomUUID(), 'TCA (Tax sou Chif Afè)', 10)
    db.prepare(`INSERT INTO tax_rates (id, name, rate, is_default) VALUES (?, ?, ?, 0)`).run(
      randomUUID(),
      'San Taks',
      0
    )
  }

  const countCurrencies = db.prepare('SELECT COUNT(*) as c FROM currencies').get() as {
    c: number
  }
  if (countCurrencies.c === 0) {
    db.prepare(
      `INSERT INTO currencies (code, name, symbol, is_base, decimals) VALUES (?, ?, ?, ?, ?)`
    ).run('HTG', 'Goud Ayisyen', 'G', 1, 2)
    db.prepare(
      `INSERT INTO currencies (code, name, symbol, is_base, decimals) VALUES (?, ?, ?, ?, ?)`
    ).run('USD', 'Dola Ameriken', '$', 0, 2)
  }

  // system_account_links: look up each role's account by the subtype it was
  // seeded with above. Only runs once (guarded like the blocks above), and
  // only links accounts that exist in DEFAULT_ACCOUNTS — if a role's account
  // was deleted/renamed later that's a user action, not something reseeded.
  const countLinks = db.prepare('SELECT COUNT(*) as c FROM system_account_links').get() as {
    c: number
  }
  if (countLinks.c === 0) {
    const findBySubtype = db.prepare('SELECT id FROM accounts WHERE subtype = ? LIMIT 1')
    const insertLink = db.prepare(
      `INSERT OR IGNORE INTO system_account_links (role, account_id) VALUES (?, ?)`
    )
    for (const [role, subtype] of Object.entries(SYSTEM_ACCOUNT_ROLES)) {
      const account = findBySubtype.get(subtype) as { id: string } | undefined
      if (account) insertLink.run(role, account.id)
    }
  }

  const countBrackets = db.prepare('SELECT COUNT(*) as c FROM iri_tax_brackets').get() as {
    c: number
  }
  if (countBrackets.c === 0) {
    const insertBracket = db.prepare(
      `INSERT INTO iri_tax_brackets (id, effective_date, bracket_order, annual_min_htg, annual_max_htg, rate)
       VALUES (?, date('now'), ?, ?, ?, ?)`
    )
    for (const b of IRI_BRACKETS_PLACEHOLDER) {
      insertBracket.run(randomUUID(), b.order, b.min, b.max, b.rate)
    }
  }

  const countOfatma = db.prepare('SELECT COUNT(*) as c FROM ofatma_risk_rates').get() as {
    c: number
  }
  if (countOfatma.c === 0) {
    const insertOfatma = db.prepare(
      `INSERT INTO ofatma_risk_rates (risk_category, rate, effective_date) VALUES (?, ?, date('now'))`
    )
    for (const r of OFATMA_RATES_PLACEHOLDER) {
      insertOfatma.run(r.category, r.rate)
    }
  }

  const defaultSettings: Record<string, string> = {
    base_currency: 'HTG',
    second_currency: 'USD',
    exchange_rate: '132',
    language: 'ht',
    invoice_prefix: 'FAK',
    next_invoice_number: '1',
    bill_prefix: 'FRN',
    next_bill_number: '1',
    fiscal_year_start_month: '1',
    tax_enabled: '1'
  }
  const insertSetting = db.prepare(
    `INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`
  )
  for (const [key, value] of Object.entries(defaultSettings)) {
    insertSetting.run(key, value)
  }
}
