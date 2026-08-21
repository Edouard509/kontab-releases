import { ipcMain, dialog } from 'electron'
import { copyFileSync, existsSync, unlinkSync } from 'fs'
import { join } from 'path'
import {
  createCompany,
  deleteCompanyMeta,
  getLastOpenedCompanyId,
  listCompanies,
  setLastOpenedCompany,
  updateCompanyMeta,
  companiesDir
} from '../db/registry'
import { closeCompanyDb, openCompanyDb } from '../db/company'

export function registerCompanyHandlers(): void {
  ipcMain.handle('companies:list', () => listCompanies())

  ipcMain.handle('companies:lastOpened', () => getLastOpenedCompanyId())

  ipcMain.handle(
    'companies:create',
    (_e, input: { name: string; country: string; currency: string }) => {
      const meta = createCompany(input)
      // Initialize the database file (creates schema + seed data)
      openCompanyDb(meta.id)
      return meta
    }
  )

  ipcMain.handle('companies:setActive', (_e, companyId: string) => {
    setLastOpenedCompany(companyId)
    return true
  })

  ipcMain.handle(
    'companies:update',
    (_e, companyId: string, patch: { name?: string; country?: string; currency?: string }) => {
      return updateCompanyMeta(companyId, patch)
    }
  )

  ipcMain.handle('companies:delete', (_e, companyId: string) => {
    closeCompanyDb(companyId)
    const dbPath = join(companiesDir(), `${companyId}.db`)
    for (const suffix of ['', '-wal', '-shm']) {
      const p = dbPath + suffix
      if (existsSync(p)) unlinkSync(p)
    }
    deleteCompanyMeta(companyId)
    return true
  })

  ipcMain.handle('companies:setLogo', async (_e, companyId: string) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg'] }]
    })
    if (result.canceled || result.filePaths.length === 0) return undefined
    const src = result.filePaths[0]
    const ext = src.split('.').pop()
    const dest = join(companiesDir(), `${companyId}-logo.${ext}`)
    copyFileSync(src, dest)
    updateCompanyMeta(companyId, { logoPath: dest })
    return dest
  })
}
