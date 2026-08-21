import { ipcMain } from 'electron';
import { openCompanyDb } from '../db/company';
export function registerSettingsHandlers() {
    ipcMain.handle('settings:get', (_e, companyId) => {
        const db = openCompanyDb(companyId);
        const rows = db.prepare('SELECT key, value FROM settings').all();
        const settings = {};
        for (const row of rows)
            settings[row.key] = row.value;
        return settings;
    });
    ipcMain.handle('settings:update', (_e, companyId, patch) => {
        const db = openCompanyDb(companyId);
        const upsert = db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`);
        const tx = db.transaction((entries) => {
            for (const [k, v] of entries)
                upsert.run(k, v);
        });
        tx(Object.entries(patch));
        const rows = db.prepare('SELECT key, value FROM settings').all();
        const settings = {};
        for (const row of rows)
            settings[row.key] = row.value;
        return settings;
    });
}
