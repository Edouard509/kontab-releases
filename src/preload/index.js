import { contextBridge, ipcRenderer } from 'electron';
const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);
const api = {
    companies: {
        list: () => invoke('companies:list'),
        lastOpened: () => invoke('companies:lastOpened'),
        create: (input) => invoke('companies:create', input),
        setActive: (companyId) => invoke('companies:setActive', companyId),
        update: (companyId, patch) => invoke('companies:update', companyId, patch),
        delete: (companyId) => invoke('companies:delete', companyId),
        setLogo: (companyId) => invoke('companies:setLogo', companyId)
    },
    contacts: {
        list: (companyId, kind) => invoke('contacts:list', companyId, kind),
        get: (companyId, id) => invoke('contacts:get', companyId, id),
        create: (companyId, input) => invoke('contacts:create', companyId, input),
        update: (companyId, id, input) => invoke('contacts:update', companyId, id, input),
        archive: (companyId, id) => invoke('contacts:archive', companyId, id)
    },
    accounts: {
        list: (companyId) => invoke('accounts:list', companyId),
        create: (companyId, input) => invoke('accounts:create', companyId, input),
        update: (companyId, id, input) => invoke('accounts:update', companyId, id, input),
        archive: (companyId, id) => invoke('accounts:archive', companyId, id)
    },
    taxRates: {
        list: (companyId) => invoke('taxRates:list', companyId),
        create: (companyId, input) => invoke('taxRates:create', companyId, input),
        archive: (companyId, id) => invoke('taxRates:archive', companyId, id)
    },
    settings: {
        get: (companyId) => invoke('settings:get', companyId),
        update: (companyId, patch) => invoke('settings:update', companyId, patch)
    },
    invoices: {
        list: (companyId) => invoke('invoices:list', companyId),
        get: (companyId, id) => invoke('invoices:get', companyId, id),
        create: (companyId, input) => invoke('invoices:create', companyId, input),
        update: (companyId, id, input) => invoke('invoices:update', companyId, id, input),
        delete: (companyId, id) => invoke('invoices:delete', companyId, id),
        setStatus: (companyId, id, status) => invoke('invoices:setStatus', companyId, id, status)
    },
    payments: {
        listForInvoice: (companyId, invoiceId) => invoke('payments:listForInvoice', companyId, invoiceId),
        list: (companyId) => invoke('payments:list', companyId),
        create: (companyId, input) => invoke('payments:create', companyId, input),
        delete: (companyId, id) => invoke('payments:delete', companyId, id)
    },
    expenses: {
        list: (companyId) => invoke('expenses:list', companyId),
        get: (companyId, id) => invoke('expenses:get', companyId, id),
        create: (companyId, input) => invoke('expenses:create', companyId, input),
        update: (companyId, id, input) => invoke('expenses:update', companyId, id, input),
        delete: (companyId, id) => invoke('expenses:delete', companyId, id)
    },
    reports: {
        profitAndLoss: (companyId, periodStart, periodEnd) => invoke('reports:profitAndLoss', companyId, periodStart, periodEnd),
        balanceSheet: (companyId, asOf) => invoke('reports:balanceSheet', companyId, asOf),
        arAging: (companyId) => invoke('reports:arAging', companyId),
        dashboard: (companyId) => invoke('reports:dashboard', companyId)
    },
    pdf: {
        exportInvoice: (companyId, invoiceId) => invoke('pdf:exportInvoice', companyId, invoiceId)
    }
};
contextBridge.exposeInMainWorld('api', api);
