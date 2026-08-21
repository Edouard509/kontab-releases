import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import type { Contact, ContactKind } from '../../shared/types'

export function registerContactHandlers(): void {
  ipcMain.handle('contacts:list', (_e, companyId: string, kind?: ContactKind) => {
    const db = openCompanyDb(companyId)
    if (kind) {
      return db
        .prepare(
          `SELECT * FROM contacts WHERE is_archived = 0 AND (kind = ? OR kind = 'both') ORDER BY name`
        )
        .all(kind) as Contact[]
    }
    return db.prepare(`SELECT * FROM contacts WHERE is_archived = 0 ORDER BY name`).all() as Contact[]
  })

  ipcMain.handle('contacts:get', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM contacts WHERE id = ?').get(id) as Contact | undefined
  })

  ipcMain.handle(
    'contacts:create',
    (_e, companyId: string, input: Omit<Contact, 'id' | 'created_at' | 'is_archived'>) => {
      const db = openCompanyDb(companyId)
      const id = randomUUID()
      db.prepare(
        `INSERT INTO contacts (id, kind, name, email, phone, address, city, country, tax_id, notes)
         VALUES (@id, @kind, @name, @email, @phone, @address, @city, @country, @tax_id, @notes)`
      ).run({ id, ...input })
      return db.prepare('SELECT * FROM contacts WHERE id = ?').get(id) as Contact
    }
  )

  ipcMain.handle(
    'contacts:update',
    (_e, companyId: string, id: string, input: Partial<Contact>) => {
      const db = openCompanyDb(companyId)
      const existing = db.prepare('SELECT * FROM contacts WHERE id = ?').get(id) as Contact
      const merged = { ...existing, ...input }
      db.prepare(
        `UPDATE contacts SET kind=@kind, name=@name, email=@email, phone=@phone, address=@address,
         city=@city, country=@country, tax_id=@tax_id, notes=@notes WHERE id=@id`
      ).run(merged)
      return db.prepare('SELECT * FROM contacts WHERE id = ?').get(id) as Contact
    }
  )

  ipcMain.handle('contacts:archive', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    db.prepare('UPDATE contacts SET is_archived = 1 WHERE id = ?').run(id)
    return true
  })
}
