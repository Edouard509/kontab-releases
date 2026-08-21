import Database from 'better-sqlite3'
import { join } from 'path'
import { readFileSync } from 'fs'
import { is } from '@electron-toolkit/utils'
import { app } from 'electron'
import { companiesDir } from './registry'
import { seedCompanyDatabase } from './seed'
import { backfillLedger } from '../ledger/backfill'

const openDatabases = new Map<string, Database.Database>()

function schemaPath(): string {
  if (is.dev) {
    // __dirname points at out/main during dev too (electron-vite runs from out/)
    return join(__dirname, '../../src/main/db/schema.sql')
  }
  // In production, schema.sql is copied into resources/ via electron-builder extraResources
  return join(process.resourcesPath, 'schema.sql')
}

export function openCompanyDb(companyId: string): Database.Database {
  const existing = openDatabases.get(companyId)
  if (existing) return existing

  const dbPath = join(companiesDir(), `${companyId}.db`)
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  const schema = readFileSync(schemaPath(), 'utf-8')
  db.exec(schema)
  seedCompanyDatabase(db)
  backfillLedger(db)

  openDatabases.set(companyId, db)
  return db
}

export function closeCompanyDb(companyId: string): void {
  const db = openDatabases.get(companyId)
  if (db) {
    db.close()
    openDatabases.delete(companyId)
  }
}

export function closeAllDatabases(): void {
  for (const [id] of openDatabases) closeCompanyDb(id)
}

export function appDataRoot(): string {
  return app.getPath('userData')
}
