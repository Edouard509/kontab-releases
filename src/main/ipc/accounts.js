import { ipcMain } from 'electron';
import { randomUUID } from 'crypto';
import { openCompanyDb } from '../db/company';
export function registerAccountHandlers() {
    ipcMain.handle('accounts:list', (_e, companyId) => {
        const db = openCompanyDb(companyId);
        return db
            .prepare('SELECT * FROM accounts WHERE is_archived = 0 ORDER BY code')
            .all();
    });
    ipcMain.handle('accounts:create', (_e, companyId, input) => {
        const db = openCompanyDb(companyId);
        const id = randomUUID();
        db.prepare(`INSERT INTO accounts (id, code, name, type, subtype, description, is_default)
         VALUES (?, ?, ?, ?, ?, ?, 0)`).run(id, input.code, input.name, input.type, input.subtype ?? null, input.description ?? null);
        return db.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
    });
    ipcMain.handle('accounts:update', (_e, companyId, id, input) => {
        const db = openCompanyDb(companyId);
        const existing = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
        const merged = { ...existing, ...input };
        db.prepare(`UPDATE accounts SET code=@code, name=@name, type=@type, subtype=@subtype, description=@description WHERE id=@id`).run(merged);
        return db.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
    });
    ipcMain.handle('accounts:archive', (_e, companyId, id) => {
        const db = openCompanyDb(companyId);
        db.prepare('UPDATE accounts SET is_archived = 1 WHERE id = ? AND is_default = 0').run(id);
        return true;
    });
    ipcMain.handle('taxRates:list', (_e, companyId) => {
        const db = openCompanyDb(companyId);
        return db.prepare('SELECT * FROM tax_rates WHERE is_archived = 0 ORDER BY rate DESC').all();
    });
    ipcMain.handle('taxRates:create', (_e, companyId, input) => {
        const db = openCompanyDb(companyId);
        const id = randomUUID();
        db.prepare('INSERT INTO tax_rates (id, name, rate, is_default) VALUES (?, ?, ?, 0)').run(id, input.name, input.rate);
        return db.prepare('SELECT * FROM tax_rates WHERE id = ?').get(id);
    });
    ipcMain.handle('taxRates:archive', (_e, companyId, id) => {
        const db = openCompanyDb(companyId);
        db.prepare('UPDATE tax_rates SET is_archived = 1 WHERE id = ?').run(id);
        return true;
    });
}
