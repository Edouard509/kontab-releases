import { randomUUID } from 'crypto'
// Type-only: postingService.ts never calls openCompanyDb() itself, only uses
// its return type to type-annotate the `db` parameter every function here
// takes. Keeping this a type-only import matters - documentPosting.ts and
// backfill.ts need the same type, and backfill.ts is called from
// db/company.ts itself; a real (value) import here would create a runtime
// import cycle through company.ts -> backfill.ts -> ... -> postingService.ts
// -> company.ts.
import type { openCompanyDb } from '../db/company'
import type { JournalSourceType, PaymentMethod, SystemAccountRole } from '../../shared/types'

/**
 * Phase 5: the actual double-entry posting engine for journal_entries/
 * journal_lines (schema landed in Phase 2, unused until now). This replaces
 * the "Kontab keeps simplified books" framing Reports.tsx used to carry -
 * every invoice, bill, and payment now posts a real balanced entry.
 *
 * Phase 6 wires P&L and Balance Sheet onto this ledger (see
 * ledger/queries.ts), and adds a Journal + Trial Balance viewer. A/R Aging
 * stays on the invoices table directly - its due-date bucketing per
 * contact isn't something a single account balance can express. Since
 * flipping reports onto the ledger means any company database created
 * before this phase needs its historical invoices/bills/expenses/payments
 * posted retroactively (or their numbers would silently disappear from
 * every report), see ledger/backfill.ts - it runs once per company-db open,
 * right after seeding, same choke point schema/seed changes already use to
 * reach existing companies.
 *
 * Posting model is delete-and-repost per source document, not append-only
 * reversal entries: this app already treats source rows this way (e.g.
 * invoices.ts's update handler deletes and reinserts invoice_items wholesale
 * rather than diffing them), so a source's journal entry follows the same
 * "current state, not history" rule. A real audit-trail ledger would use
 * is_reversal_of instead; that column exists in schema.sql for whoever
 * upgrades this later, but nothing here writes to it.
 */

export interface PostingLine {
  accountId: string
  contactId?: string | null
  currency: string
  exchangeRate: number
  debit: number
  credit: number
  memo?: string | null
}

export interface PostingInput {
  entryDate: string
  memo?: string | null
  sourceType: JournalSourceType
  sourceId: string
  lines: PostingLine[]
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

// Every posting helper looks its accounts up by role rather than hardcoding
// an id (system_account_links, seeded from accounts.subtype - see seed.ts).
// Throws instead of silently skipping a line: an invoice/bill/payment with
// nowhere to post is a configuration problem the user needs to see, not a
// half-posted entry.
export function resolveAccountId(db: ReturnType<typeof openCompanyDb>, role: SystemAccountRole): string {
  const row = db.prepare('SELECT account_id FROM system_account_links WHERE role = ?').get(role) as
    | { account_id: string }
    | undefined
  if (!row) {
    throw new Error(
      `Pa gen kont ki lye ak wòl "${role}" (system_account_links) - verifye Plan Kontab la.`
    )
  }
  return row.account_id
}

// Manual cash/bank payments don't carry a bank-account choice in the UI yet
// (Payment.method is 'cash'|'check'|'transfer'|'card'|'mobile'|'other', not
// an account id), so this is the simplification: 'cash' hits the cash
// till, everything else hits the bank account matching the payment's own
// currency. Mobile-money *webhooks* (mobile_payment_transactions, still
// unbuilt) will want moncash_clearing/natcash_clearing instead - that's a
// different code path from a manually-entered method:'mobile' payment.
export function cashRoleFor(method: PaymentMethod, currency: string): SystemAccountRole {
  if (method === 'cash') return 'cash'
  return currency === 'USD' ? 'bank_usd' : 'bank_htg'
}

function deleteExistingEntries(
  db: ReturnType<typeof openCompanyDb>,
  sourceType: JournalSourceType,
  sourceId: string
): void {
  const existing = db
    .prepare('SELECT id FROM journal_entries WHERE source_type = ? AND source_id = ?')
    .all(sourceType, sourceId) as { id: string }[]
  for (const e of existing) {
    db.prepare('DELETE FROM journal_lines WHERE entry_id = ?').run(e.id)
    db.prepare('DELETE FROM journal_entries WHERE id = ?').run(e.id)
  }
}

// Removes whatever was previously posted for a source and nothing else -
// used when a document moves back to draft/void, or is deleted outright.
export function voidEntriesFor(
  db: ReturnType<typeof openCompanyDb>,
  sourceType: JournalSourceType,
  sourceId: string
): void {
  const tx = db.transaction(() => deleteExistingEntries(db, sourceType, sourceId))
  tx()
}

// Replaces whatever was previously posted for (sourceType, sourceId) with
// this entry. Verified in base-currency terms (debit_base vs credit_base) -
// lines can each carry their own currency/exchange_rate, but the ledger
// itself always has to balance in the company's base currency. Throws
// rather than posting an unbalanced entry: an unbalanced ledger is worse
// than no ledger.
export function postEntry(db: ReturnType<typeof openCompanyDb>, input: PostingInput): void {
  const tx = db.transaction(() => {
    deleteExistingEntries(db, input.sourceType, input.sourceId)
    if (input.lines.length === 0) return

    let totalDebitBase = 0
    let totalCreditBase = 0
    const prepared = input.lines.map((l) => {
      const debitBase = round2(l.debit * l.exchangeRate)
      const creditBase = round2(l.credit * l.exchangeRate)
      totalDebitBase = round2(totalDebitBase + debitBase)
      totalCreditBase = round2(totalCreditBase + creditBase)
      return { ...l, debitBase, creditBase }
    })
    if (Math.abs(round2(totalDebitBase - totalCreditBase)) > 0.01) {
      throw new Error(
        `Antre jounal pou ${input.sourceType}:${input.sourceId} pa balanse ` +
          `(debi ${totalDebitBase} vs kredi ${totalCreditBase}) - anrejistreman refize.`
      )
    }

    const entryId = randomUUID()
    db.prepare(
      `INSERT INTO journal_entries (id, entry_date, memo, source_type, source_id)
       VALUES (?, ?, ?, ?, ?)`
    ).run(entryId, input.entryDate, input.memo ?? null, input.sourceType, input.sourceId)

    const insertLine = db.prepare(
      `INSERT INTO journal_lines
       (id, entry_id, account_id, contact_id, currency, exchange_rate, debit, credit, debit_base, credit_base, memo, line_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    prepared.forEach((l, idx) => {
      insertLine.run(
        randomUUID(),
        entryId,
        l.accountId,
        l.contactId ?? null,
        l.currency,
        l.exchangeRate,
        l.debit,
        l.credit,
        l.debitBase,
        l.creditBase,
        l.memo ?? null,
        idx
      )
    })
  })
  tx()
}
