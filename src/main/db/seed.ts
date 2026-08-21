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
  { code: '1010', name: 'Bank - Kont Kouran', type: 'asset', subtype: 'bank' },
  { code: '1020', name: 'Bank - Kont Dola (USD)', type: 'asset', subtype: 'bank' },
  { code: '1100', name: 'Kont Kliyan (Comptes clients)', type: 'asset', subtype: 'accounts_receivable' },
  { code: '1200', name: 'Envantè / Stòk', type: 'asset', subtype: 'inventory' },
  { code: '1500', name: 'Ekipman ak Materyèl', type: 'asset', subtype: 'fixed_asset' },
  { code: '2000', name: 'Kont Founisè (Comptes fournisseurs)', type: 'liability', subtype: 'accounts_payable' },
  { code: '2100', name: 'Taks pou Peye (TCA)', type: 'liability', subtype: 'tax_payable' },
  { code: '2200', name: 'Prè / Dèt', type: 'liability', subtype: 'loan' },
  { code: '3000', name: 'Kapital Mèt Antrepriz', type: 'equity', subtype: 'owner_equity' },
  { code: '3100', name: 'Rezilta Egzèsis (Bénéfices non distribués)', type: 'equity', subtype: 'retained_earnings' },
  { code: '4000', name: 'Vant / Revni Sèvis', type: 'income', subtype: 'sales' },
  { code: '4100', name: 'Lòt Revni', type: 'income', subtype: 'other_income' },
  { code: '5000', name: 'Achte Machandiz', type: 'expense', subtype: 'cost_of_goods' },
  { code: '6000', name: 'Salè ak Benefis Anplwaye', type: 'expense', subtype: 'payroll' },
  { code: '6100', name: 'Lwaye', type: 'expense', subtype: 'rent' },
  { code: '6200', name: 'Elektrisite / Kouran', type: 'expense', subtype: 'utilities' },
  { code: '6300', name: 'Kominikasyon (Telefòn/Entènèt)', type: 'expense', subtype: 'communications' },
  { code: '6400', name: 'Transpò', type: 'expense', subtype: 'transport' },
  { code: '6500', name: 'Founiti Biwo', type: 'expense', subtype: 'supplies' },
  { code: '6600', name: 'Piblisite ak Maketing', type: 'expense', subtype: 'marketing' },
  { code: '6700', name: 'Frè Bankè', type: 'expense', subtype: 'bank_fees' },
  { code: '6900', name: 'Lòt Depans', type: 'expense', subtype: 'other_expense' }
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

  const defaultSettings: Record<string, string> = {
    base_currency: 'HTG',
    second_currency: 'USD',
    exchange_rate: '132',
    language: 'ht',
    invoice_prefix: 'FAK',
    next_invoice_number: '1',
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
