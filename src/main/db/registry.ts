import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { randomUUID } from 'crypto'

export interface CompanyMeta {
  id: string
  name: string
  fileName: string
  country: string
  currency: string
  logoPath?: string
  createdAt: string
}

interface RegistryFile {
  companies: CompanyMeta[]
  lastOpenedCompanyId?: string
}

function registryPath(): string {
  return join(app.getPath('userData'), 'registry.json')
}

export function companiesDir(): string {
  const dir = join(app.getPath('userData'), 'companies')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

function readRegistry(): RegistryFile {
  const p = registryPath()
  if (!existsSync(p)) {
    return { companies: [] }
  }
  try {
    return JSON.parse(readFileSync(p, 'utf-8')) as RegistryFile
  } catch {
    return { companies: [] }
  }
}

function writeRegistry(data: RegistryFile): void {
  writeFileSync(registryPath(), JSON.stringify(data, null, 2), 'utf-8')
}

export function listCompanies(): CompanyMeta[] {
  return readRegistry().companies
}

export function getCompany(id: string): CompanyMeta | undefined {
  return readRegistry().companies.find((c) => c.id === id)
}

export function createCompany(input: {
  name: string
  country: string
  currency: string
}): CompanyMeta {
  const registry = readRegistry()
  const id = randomUUID()
  const fileName = `${id}.db`
  const meta: CompanyMeta = {
    id,
    name: input.name,
    fileName,
    country: input.country,
    currency: input.currency,
    createdAt: new Date().toISOString()
  }
  registry.companies.push(meta)
  registry.lastOpenedCompanyId = id
  writeRegistry(registry)
  return meta
}

export function updateCompanyMeta(id: string, patch: Partial<CompanyMeta>): CompanyMeta | undefined {
  const registry = readRegistry()
  const idx = registry.companies.findIndex((c) => c.id === id)
  if (idx === -1) return undefined
  registry.companies[idx] = { ...registry.companies[idx], ...patch }
  writeRegistry(registry)
  return registry.companies[idx]
}

export function deleteCompanyMeta(id: string): void {
  const registry = readRegistry()
  registry.companies = registry.companies.filter((c) => c.id !== id)
  if (registry.lastOpenedCompanyId === id) registry.lastOpenedCompanyId = undefined
  writeRegistry(registry)
}

export function setLastOpenedCompany(id: string): void {
  const registry = readRegistry()
  registry.lastOpenedCompanyId = id
  writeRegistry(registry)
}

export function getLastOpenedCompanyId(): string | undefined {
  return readRegistry().lastOpenedCompanyId
}
