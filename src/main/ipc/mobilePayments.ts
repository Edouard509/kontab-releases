import { ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { openCompanyDb } from '../db/company'
import { recordInvoicePayment } from './payments'
import type { Invoice, MobilePaymentProvider, MobilePaymentStatus, MobilePaymentTransaction } from '../../shared/types'

/**
 * MonCash/Natcash groundwork - deliberately NOT a real gateway integration
 * yet. This app is an Electron desktop app with no public URL, so it can't
 * receive an inbound webhook the way a hosted service would; the real
 * integration (once API docs/credentials exist) will almost certainly need
 * to either poll a "check transaction status" endpoint by order_id, or run
 * through a companion relay - that's a design decision for when the actual
 * provider docs are in hand, not something to guess at here.
 *
 * What this DOES give you right now: mobile_payment_transactions becomes a
 * real, usable record of "a customer said they'd pay/paid via MonCash or
 * Natcash for this invoice" - initiate() logs the pending request,
 * markCompleted()/markFailed() let a person confirm it happened (checked
 * against the provider's own merchant app or an SMS confirmation) the same
 * way an automated webhook eventually will. markCompleted() posts a real
 * payment through recordInvoicePayment - the exact same insert/recalc/GL-
 * post path a manually-entered payment takes - so the invoice balance and
 * ledger are already correct today, with only the "how did we find out"
 * step (a person clicking a button vs. an automated callback) left to fill
 * in later.
 */

interface InitiateInput {
  invoice_id: string
  provider: MobilePaymentProvider
  phone_number?: string | null
}

export function registerMobilePaymentHandlers(): void {
  ipcMain.handle('mobilePayments:list', (_e, companyId: string) => {
    const db = openCompanyDb(companyId)
    return db
      .prepare(
        `SELECT mp.*, i.number as invoice_number FROM mobile_payment_transactions mp
         LEFT JOIN invoices i ON i.id = mp.invoice_id
         ORDER BY mp.created_at DESC`
      )
      .all()
  })

  ipcMain.handle('mobilePayments:get', (_e, companyId: string, id: string) => {
    const db = openCompanyDb(companyId)
    return db.prepare('SELECT * FROM mobile_payment_transactions WHERE id = ?').get(id) as
      | MobilePaymentTransaction
      | undefined
  })

  ipcMain.handle('mobilePayments:initiate', (_e, companyId: string, input: InitiateInput) => {
    const db = openCompanyDb(companyId)
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(input.invoice_id) as
      | Invoice
      | undefined
    if (!invoice) throw new Error('Invoice not found')

    const id = randomUUID()
    // A locally-generated order id, not one issued by MonCash/Natcash - the
    // real integration will need to reconcile this against whatever id
    // scheme the provider actually uses (send it as our reference, store
    // their id back into provider_transaction_id on completion).
    const orderId = `KTB-${Date.now()}`
    const balance = Math.round((invoice.total - invoice.amount_paid) * 100) / 100

    db.prepare(
      `INSERT INTO mobile_payment_transactions (id, provider, invoice_id, order_id, phone_number, amount, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
    ).run(id, input.provider, input.invoice_id, orderId, input.phone_number ?? null, balance, invoice.currency)

    return db.prepare('SELECT * FROM mobile_payment_transactions WHERE id = ?').get(id) as MobilePaymentTransaction
  })

  ipcMain.handle(
    'mobilePayments:markCompleted',
    (_e, companyId: string, id: string, providerTransactionId?: string) => {
      const db = openCompanyDb(companyId)
      const transaction = db.prepare('SELECT * FROM mobile_payment_transactions WHERE id = ?').get(id) as
        | MobilePaymentTransaction
        | undefined
      if (!transaction) throw new Error('Transaction not found')
      if (transaction.status === 'completed') {
        return transaction // already done - no-op rather than posting a second payment
      }
      if (!transaction.invoice_id) throw new Error('Transaction has no linked invoice')

      const tx = db.transaction(() => {
        db.prepare(
          `UPDATE mobile_payment_transactions
           SET status = 'completed', completed_at = datetime('now'), provider_transaction_id = ?
           WHERE id = ?`
        ).run(providerTransactionId ?? transaction.provider_transaction_id, id)

        recordInvoicePayment(db, {
          invoice_id: transaction.invoice_id!,
          date: new Date().toISOString().slice(0, 10),
          amount: transaction.amount,
          currency: transaction.currency,
          exchange_rate: 1,
          method: 'mobile',
          reference: `${transaction.provider} ${transaction.order_id}`,
          notes: null
        })
      })
      tx()

      return db.prepare('SELECT * FROM mobile_payment_transactions WHERE id = ?').get(id) as MobilePaymentTransaction
    }
  )

  ipcMain.handle(
    'mobilePayments:markFailed',
    (_e, companyId: string, id: string, status: Exclude<MobilePaymentStatus, 'pending' | 'completed'>) => {
      const db = openCompanyDb(companyId)
      db.prepare('UPDATE mobile_payment_transactions SET status = ? WHERE id = ?').run(status, id)
      return db.prepare('SELECT * FROM mobile_payment_transactions WHERE id = ?').get(id) as MobilePaymentTransaction
    }
  )
}
