import Database from 'better-sqlite3';
import { join } from 'path';
import { readFileSync } from 'fs';
import { is } from '@electron-toolkit/utils';
import { app } from 'electron';
import { companiesDir } from './registry';
import { seedCompanyDatabase } from './seed';
const openDatabases = new Map();
function schemaPath() {
    if (is.dev) {
        // __dirname points at out/main during dev too (electron-vite runs from out/)
        return join(__dirname, '../../src/main/db/schema.sql');
    }
    // In production, schema.sql is copied into resources/ via electron-builder extraResources
    return join(process.resourcesPath, 'schema.sql');
}
export function openCompanyDb(companyId) {
    const existing = openDatabases.get(companyId);
    if (existing)
        return existing;
    const dbPath = join(companiesDir(), `${companyId}.db`);
    const db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    const schema = readFileSync(schemaPath(), 'utf-8');
    db.exec(schema);
    seedCompanyDatabase(db);
    openDatabases.set(companyId, db);
    return db;
}
export function closeCompanyDb(companyId) {
    const db = openDatabases.get(companyId);
    if (db) {
        db.close();
        openDatabases.delete(companyId);
    }
}
export function closeAllDatabases() {
    for (const [id] of openDatabases)
        closeCompanyDb(id);
}
export function appDataRoot() {
    return app.getPath('userData');
}
