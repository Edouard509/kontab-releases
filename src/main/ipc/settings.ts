import { ipcMain } from 'electron'
import { openCompanyDb } from '../db/company'
import type { CompanySettings } from '../../shared/types'

export function registerSettingsHandlers(): void {
  ipcMain.handle('settings:get', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    const rows = db.prepare('SELECT key, value FROM settings').all() as {
      key: string
      value: string
    }[]
    const settings: Record<string, string> = {}
    for (const row of rows) settings[row.key] = row.value
    return settings as unknown as CompanySettings
  })

  ipcMain.handle(
    'settings:update',
    (_e, companyId: string, patch: Record<string, string>) => {
      const db = openCompanyDb(companyId)
      const upsert = db.prepare(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
      )
      const tx = db.transaction((entries: [string, string][]) => {
        for (const [k, v] of entries) upsert.run(k, v)
      })
      tx(Object.entries(patch))
      const rows = db.prepare('SELECT key, value FROM settings').all() as {
        key: string
        value: string
      }[]
      const settings: Record<string, string> = {}
      for (const row of rows) settings[row.key] = row.value
      return settings as unknown as CompanySettings
    }
  )
}
