import { registerCompanyHandlers } from './companies'
import { registerContactHandlers } from './contacts'
import { registerAccountHandlers } from './accounts'
import { registerSettingsHandlers } from './settings'
import { registerInvoiceHandlers } from './invoices'
import { registerPaymentHandlers } from './payments'
import { registerBillHandlers } from './bills'
import { registerBillPaymentHandlers } from './billPayments'
import { registerExpenseHandlers } from './expenses'
import { registerReportHandlers } from './reports'
import { registerPdfHandlers } from './pdf'
import { registerDgiTaxHandlers } from './dgiTax'
import { registerEmployeeHandlers } from './employees'
import { registerPayrollHandlers } from './payroll'
import { registerMobilePaymentHandlers } from './mobilePayments'

export function registerAllIpcHandlers(): void {
  registerCompanyHandlers()
  registerContactHandlers()
  registerAccountHandlers()
  registerSettingsHandlers()
  registerInvoiceHandlers()
  registerPaymentHandlers()
  registerBillHandlers()
  registerBillPaymentHandlers()
  registerExpenseHandlers()
  registerReportHandlers()
  registerPdfHandlers()
  registerDgiTaxHandlers()
  registerEmployeeHandlers()
  registerPayrollHandlers()
  registerMobilePaymentHandlers()
}
