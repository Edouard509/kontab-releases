import { registerCompanyHandlers } from './companies';
import { registerContactHandlers } from './contacts';
import { registerAccountHandlers } from './accounts';
import { registerSettingsHandlers } from './settings';
import { registerInvoiceHandlers } from './invoices';
import { registerPaymentHandlers } from './payments';
import { registerExpenseHandlers } from './expenses';
import { registerReportHandlers } from './reports';
import { registerPdfHandlers } from './pdf';
export function registerAllIpcHandlers() {
    registerCompanyHandlers();
    registerContactHandlers();
    registerAccountHandlers();
    registerSettingsHandlers();
    registerInvoiceHandlers();
    registerPaymentHandlers();
    registerExpenseHandlers();
    registerReportHandlers();
    registerPdfHandlers();
}
