import { contextBridge, ipcRenderer } from 'electron'

const invoke = (channel: string, ...args: unknown[]): Promise<unknown> =>
  ipcRenderer.invoke(channel, ...args)

const api = {
  companies: {
    list: () => invoke('companies:list'),
    lastOpened: () => invoke('companies:lastOpened'),
    create: (input: { name: string; country: string; currency: string }) =>
      invoke('companies:create', input),
    setActive: (companyId: string) => invoke('companies:setActive', companyId),
    update: (companyId: string, patch: Record<string, unknown>) =>
      invoke('companies:update', companyId, patch),
    delete: (companyId: string) => invoke('companies:delete', companyId),
    setLogo: (companyId: string) => invoke('companies:setLogo', companyId)
  },
  contacts: {
    list: (companyId: string, kind?: string) => invoke('contacts:list', companyId, kind),
    get: (companyId: string, id: string) => invoke('contacts:get', companyId, id),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('contacts:create', companyId, input),
    update: (companyId: string, id: string, input: Record<string, unknown>) =>
      invoke('contacts:update', companyId, id, input),
    archive: (companyId: string, id: string) => invoke('contacts:archive', companyId, id)
  },
  accounts: {
    list: (companyId: string) => invoke('accounts:list', companyId),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('accounts:create', companyId, input),
    update: (companyId: string, id: string, input: Record<string, unknown>) =>
      invoke('accounts:update', companyId, id, input),
    archive: (companyId: string, id: string) => invoke('accounts:archive', companyId, id)
  },
  taxRates: {
    list: (companyId: string) => invoke('taxRates:list', companyId),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('taxRates:create', companyId, input),
    archive: (companyId: string, id: string) => invoke('taxRates:archive', companyId, id)
  },
  settings: {
    get: (companyId: string) => invoke('settings:get', companyId),
    update: (companyId: string, patch: Record<string, string>) =>
      invoke('settings:update', companyId, patch)
  },
  invoices: {
    list: (companyId: string) => invoke('invoices:list', companyId),
    get: (companyId: string, id: string) => invoke('invoices:get', companyId, id),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('invoices:create', companyId, input),
    update: (companyId: string, id: string, input: Record<string, unknown>) =>
      invoke('invoices:update', companyId, id, input),
    delete: (companyId: string, id: string) => invoke('invoices:delete', companyId, id),
    setStatus: (companyId: string, id: string, status: string) =>
      invoke('invoices:setStatus', companyId, id, status)
  },
  payments: {
    listForInvoice: (companyId: string, invoiceId: string) =>
      invoke('payments:listForInvoice', companyId, invoiceId),
    list: (companyId: string) => invoke('payments:list', companyId),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('payments:create', companyId, input),
    delete: (companyId: string, id: string) => invoke('payments:delete', companyId, id)
  },
  bills: {
    list: (companyId: string) => invoke('bills:list', companyId),
    get: (companyId: string, id: string) => invoke('bills:get', companyId, id),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('bills:create', companyId, input),
    update: (companyId: string, id: string, input: Record<string, unknown>) =>
      invoke('bills:update', companyId, id, input),
    delete: (companyId: string, id: string) => invoke('bills:delete', companyId, id),
    setStatus: (companyId: string, id: string, status: string) =>
      invoke('bills:setStatus', companyId, id, status)
  },
  billPayments: {
    listForBill: (companyId: string, billId: string) =>
      invoke('billPayments:listForBill', companyId, billId),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('billPayments:create', companyId, input),
    delete: (companyId: string, id: string) => invoke('billPayments:delete', companyId, id)
  },
  expenses: {
    list: (companyId: string) => invoke('expenses:list', companyId),
    get: (companyId: string, id: string) => invoke('expenses:get', companyId, id),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('expenses:create', companyId, input),
    update: (companyId: string, id: string, input: Record<string, unknown>) =>
      invoke('expenses:update', companyId, id, input),
    delete: (companyId: string, id: string) => invoke('expenses:delete', companyId, id)
  },
  reports: {
    profitAndLoss: (companyId: string, periodStart: string, periodEnd: string) =>
      invoke('reports:profitAndLoss', companyId, periodStart, periodEnd),
    balanceSheet: (companyId: string, asOf: string) => invoke('reports:balanceSheet', companyId, asOf),
    arAging: (companyId: string) => invoke('reports:arAging', companyId),
    dashboard: (companyId: string) => invoke('reports:dashboard', companyId),
    journal: (companyId: string, periodStart: string, periodEnd: string) =>
      invoke('reports:journal', companyId, periodStart, periodEnd),
    trialBalance: (companyId: string, asOf: string) => invoke('reports:trialBalance', companyId, asOf),
    accountRegister: (companyId: string, accountId: string) =>
      invoke('reports:accountRegister', companyId, accountId)
  },
  pdf: {
    exportInvoice: (companyId: string, invoiceId: string) =>
      invoke('pdf:exportInvoice', companyId, invoiceId)
  },
  dgiTax: {
    monthlySummary: (companyId: string, periodYear: number, periodMonth: number) =>
      invoke('dgiTax:monthlySummary', companyId, periodYear, periodMonth),
    listDeclarations: (companyId: string) => invoke('dgiTax:listDeclarations', companyId),
    getDeclaration: (companyId: string, periodYear: number, periodMonth: number) =>
      invoke('dgiTax:getDeclaration', companyId, periodYear, periodMonth),
    generateDeclaration: (companyId: string, periodYear: number, periodMonth: number) =>
      invoke('dgiTax:generateDeclaration', companyId, periodYear, periodMonth),
    finalizeDeclaration: (companyId: string, id: string) => invoke('dgiTax:finalizeDeclaration', companyId, id),
    markSubmitted: (companyId: string, id: string) => invoke('dgiTax:markSubmitted', companyId, id),
    exportCsv: (companyId: string, id: string) => invoke('dgiTax:exportCsv', companyId, id)
  },
  mobilePayments: {
    list: (companyId: string) => invoke('mobilePayments:list', companyId),
    get: (companyId: string, id: string) => invoke('mobilePayments:get', companyId, id),
    initiate: (companyId: string, input: Record<string, unknown>) =>
      invoke('mobilePayments:initiate', companyId, input),
    markCompleted: (companyId: string, id: string, providerTransactionId?: string) =>
      invoke('mobilePayments:markCompleted', companyId, id, providerTransactionId),
    markFailed: (companyId: string, id: string, status: string) =>
      invoke('mobilePayments:markFailed', companyId, id, status)
  },
  employees: {
    list: (companyId: string) => invoke('employees:list', companyId),
    get: (companyId: string, id: string) => invoke('employees:get', companyId, id),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('employees:create', companyId, input),
    update: (companyId: string, id: string, input: Record<string, unknown>) =>
      invoke('employees:update', companyId, id, input),
    archive: (companyId: string, id: string) => invoke('employees:archive', companyId, id)
  },
  payroll: {
    list: (companyId: string) => invoke('payroll:runs:list', companyId),
    get: (companyId: string, id: string) => invoke('payroll:runs:get', companyId, id),
    create: (companyId: string, input: Record<string, unknown>) =>
      invoke('payroll:runs:create', companyId, input),
    finalize: (companyId: string, id: string) => invoke('payroll:runs:finalize', companyId, id),
    markPaid: (companyId: string, id: string, cashRole?: string) =>
      invoke('payroll:runs:markPaid', companyId, id, cashRole),
    delete: (companyId: string, id: string) => invoke('payroll:runs:delete', companyId, id)
  }
}

contextBridge.exposeInMainWorld('api', api)

export type KontabApi = typeof api
