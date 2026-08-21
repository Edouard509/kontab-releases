import type { openCompanyDb } from '../db/company'
import { round2 } from './postingService'
import type { AccountType } from '../../shared/types'

// asset/expense accounts are debit-normal (a positive balance is a debit);
// liability/equity/income accounts are credit-normal. Every read here
// returns the natural-balance number a person expects to see - an unpaid
// bill is a positive payable, not a negative debit.
const DEBIT_NORMAL: AccountType[] = ['asset', 'expense']

function naturalBalance(type: AccountType, debit: number, credit: number): number {
  return round2(DEBIT_NORMAL.includes(type) ? debit - credit : credit - debit)
}

// Cumulative balance of every account with ledger activity up to and
// including `asOf` - what a real trial balance / balance sheet reads from.
export function getAccountBalances(
  db: ReturnType<typeof openCompanyDb>,
  asOf: string
): Map<string, number> {
  const rows = db
    .prepare(
      `SELECT a.id as account_id, a.type as type,
              COALESCE(SUM(jl.debit_base), 0) as debit, COALESCE(SUM(jl.credit_base), 0) as credit
       FROM accounts a
       JOIN journal_lines jl ON jl.account_id = a.id
       JOIN journal_entries je ON je.id = jl.entry_id
       WHERE je.entry_date <= ?
       GROUP BY a.id`
    )
    .all(asOf) as { account_id: string; type: AccountType; debit: number; credit: number }[]

  const balances = new Map<string, number>()
  for (const r of rows) balances.set(r.account_id, naturalBalance(r.type, r.debit, r.credit))
  return balances
}

// Net movement per account within [periodStart, periodEnd] - what a P&L
// wants (this period's revenue/expense), as opposed to getAccountBalances'
// cumulative-to-date reading.
export function getAccountMovements(
  db: ReturnType<typeof openCompanyDb>,
  periodStart: string,
  periodEnd: string
): Map<string, number> {
  const rows = db
    .prepare(
      `SELECT a.id as account_id, a.type as type,
              COALESCE(SUM(jl.debit_base), 0) as debit, COALESCE(SUM(jl.credit_base), 0) as credit
       FROM accounts a
       JOIN journal_lines jl ON jl.account_id = a.id
       JOIN journal_entries je ON je.id = jl.entry_id
       WHERE je.entry_date >= ? AND je.entry_date <= ?
       GROUP BY a.id`
    )
    .all(periodStart, periodEnd) as { account_id: string; type: AccountType; debit: number; credit: number }[]

  const movements = new Map<string, number>()
  for (const r of rows) movements.set(r.account_id, naturalBalance(r.type, r.debit, r.credit))
  return movements
}
