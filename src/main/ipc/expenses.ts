import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { voidEntriesFor } from '../ledger/postingService'
import { postExpenseEntry } from '../ledger/documentPosting'
import type { Expense } from '../../shared/types'

type ExpenseInput = Omit<Expense, 'id' | 'created_at'>

export function registerExpenseHandlers(): void {
  ipcMain.handle('expenses:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db
      .prepare(
        `SELECT e.*, v.name as vendor_name, a.name as account_name FROM expenses e
         LEFT JOIN contacts v ON v.id = e.vendor_id
         LEFT JOIN accounts a ON a.id = e.account_id
         ORDER BY e.date DESC, e.created_at DESC`
      )
      .all()
  })

  ipcMain.handle('expenses:get', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Expense | undefined
  })

  ipcMain.handle('expenses:create', (_e, companyId: string, input: ExpenseInput) => {
    const db = openCompanyDb(companyId)
    const id = randomUUID()
    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO expenses (id, date, vendor_id, account_id, description, amount, tax_amount, currency, exchange_rate, payment_method, reference, status)
         VALUES (@id, @date, @vendor_id, @account_id, @description, @amount, @tax_amount, @currency, @exchange_rate, @payment_method, @reference, @status)`
      ).run({ id, ...input })
      postExpenseEntry(db, id)
    })
    tx()
    return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Expense
  })

  ipcMain.handle(
    'expenses:update',
    (_e, companyId: string, id: string, input: Partial<ExpenseInput>) => {
      const db = openCompanyDb(companyId)
      const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Expense
      const merged = { ...existing, ...input }
      const tx = db.transaction(() => {
        db.prepare(
          `UPDATE expenses SET date=@date, vendor_id=@vendor_id, account_id=@account_id, description=@description,
           amount=@amount, tax_amount=@tax_amount, currency=@currency, exchange_rate=@exchange_rate,
           payment_method=@payment_method, reference=@reference, status=@status WHERE id=@id`
        ).run(merged)
        postExpenseEntry(db, id)
      })
      tx()
      return db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Expense
    }
  )

  ipcMain.handle('expenses:delete', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    const tx = db.transaction(() => {
      voidEntriesFor(db, 'expense', id)
      db.prepare('DELETE FROM expenses WHERE id = ?').run(id)
    })
    tx()
    return true
  })
}
