import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import type { Account, TaxRate } from '../../shared/types'

export function registerAccountHandlers(): void {
  ipcMain.handle('accounts:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db
      .prepare('SELECT * FROM accounts WHERE is_archived = 0 ORDER BY code')
      .all() as Account[]
  })

  ipcMain.handle(
    'accounts:create',
    (_e, companyId: string, input: Pick<Account, 'code' | 'name' | 'type' | 'subtype' | 'description'>) => {
      const db = openCompanyDb(companyId)
      const id = randomUUID()
      db.prepare(
        `INSERT INTO accounts (id, code, name, type, subtype, description, is_default)
         VALUES (?, ?, ?, ?, ?, ?, 0)`
      ).run(id, input.code, input.name, input.type, input.subtype ?? null, input.description ?? null)
      return db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as Account
    }
  )

  ipcMain.handle(
    'accounts:update',
    (_e, companyId: string, id: string, input: Partial<Account>) => {
      const db = openCompanyDb(companyId)
      const existing = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as Account
      const merged = { ...existing, ...input }
      db.prepare(
        `UPDATE accounts SET code=@code, name=@name, type=@type, subtype=@subtype, description=@description WHERE id=@id`
      ).run(merged)
      return db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as Account
    }
  )

  ipcMain.handle('accounts:archive', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    db.prepare('UPDATE accounts SET is_archived = 1 WHERE id = ? AND is_default = 0').run(id)
    return true
  })

  ipcMain.handle('taxRates:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM tax_rates WHERE is_archived = 0 ORDER BY rate DESC').all() as TaxRate[]
  })

  ipcMain.handle(
    'taxRates:create',
    (_e, companyId: string, input: { name: string; rate: number }) => {
      const db = openCompanyDb(companyId)
      const id = randomUUID()
      db.prepare('INSERT INTO tax_rates (id, name, rate, is_default) VALUES (?, ?, ?, 0)').run(
        id,
        input.name,
        input.rate
      )
      return db.prepare('SELECT * FROM tax_rates WHERE id = ?').get(id) as TaxRate
    }
  )

  ipcMain.handle('taxRates:archive', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    db.prepare('UPDATE tax_rates SET is_archived = 1 WHERE id = ?').run(id)
    return true
  })
}
