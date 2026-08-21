import { app } from 'electron';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
function registryPath() {
    return join(app.getPath('userData'), 'registry.json');
}
export function companiesDir() {
    const dir = join(app.getPath('userData'), 'companies');
    if (!existsSync(dir))
        mkdirSync(dir, { recursive: true });
    return dir;
}
function readRegistry() {
    const p = registryPath();
    if (!existsSync(p)) {
        return { companies: [] };
    }
    try {
        return JSON.parse(readFileSync(p, 'utf-8'));
    }
    catch {
        return { companies: [] };
    }
}
function writeRegistry(data) {
    writeFileSync(registryPath(), JSON.stringify(data, null, 2), 'utf-8');
}
export function listCompanies() {
    return readRegistry().companies;
}
export function getCompany(id) {
    return readRegistry().companies.find((c) => c.id === id);
}
export function createCompany(input) {
    const registry = readRegistry();
    const id = randomUUID();
    const fileName = `${id}.db`;
    const meta = {
        id,
        name: input.name,
        fileName,
        country: input.country,
        currency: input.currency,
        createdAt: new Date().toISOString()
    };
    registry.companies.push(meta);
    registry.lastOpenedCompanyId = id;
    writeRegistry(registry);
    return meta;
}
export function updateCompanyMeta(id, patch) {
    const registry = readRegistry();
    const idx = registry.companies.findIndex((c) => c.id === id);
    if (idx === -1)
        return undefined;
    registry.companies[idx] = { ...registry.companies[idx], ...patch };
    writeRegistry(registry);
    return registry.companies[idx];
}
export function deleteCompanyMeta(id) {
    const registry = readRegistry();
    registry.companies = registry.companies.filter((c) => c.id !== id);
    if (registry.lastOpenedCompanyId === id)
        registry.lastOpenedCompanyId = undefined;
    writeRegistry(registry);
}
export function setLastOpenedCompany(id) {
    const registry = readRegistry();
    registry.lastOpenedCompanyId = id;
    writeRegistry(registry);
}
export function getLastOpenedCompanyId() {
    return readRegistry().lastOpenedCompanyId;
}
