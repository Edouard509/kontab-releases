import { ipcMain } from 'electron';
import { randomUUID } from 'crypto';
import { openCompanyDb } from '../db/company';
import { deriveStatus, round2 } from './invoices';
function recalcInvoice(db, invoiceId) {
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
    if (!invoice)
        return;
    const paidRow = db
        .prepare('SELECT COALESCE(SUM(amount), 0) as paid FROM payments WHERE invoice_id = ?')
        .get(invoiceId);
    const amountPaid = round2(paidRow.paid);
    const status = deriveStatus(invoice.total, amountPaid, invoice.due_date, undefined);
    db.prepare("UPDATE invoices SET amount_paid = ?, status = ?, updated_at = datetime('now') WHERE id = ?").run(amountPaid, status, invoiceId);
}
export function registerPaymentHandlers() {
    ipcMain.handle('payments:listForInvoice', (_e, companyId, invoiceId) => {
        const db = openCompanyDb(companyId);
        return db.prepare('SELECT * FROM payments WHERE invoice_id = ? ORDER BY date').all(invoiceId);
    });
    ipcMain.handle('payments:list', (_e, companyId) => {
        const db = openCompanyDb(companyId);
        return db
            .prepare(`SELECT p.*, c.name as contact_name, i.number as invoice_number FROM payments p
         LEFT JOIN contacts c ON c.id = p.contact_id
         LEFT JOIN invoices i ON i.id = p.invoice_id
         ORDER BY p.date DESC`)
            .all();
    });
    ipcMain.handle('payments:create', (_e, companyId, input) => {
        const db = openCompanyDb(companyId);
        const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(input.invoice_id);
        const id = randomUUID();
        const tx = db.transaction(() => {
            db.prepare(`INSERT INTO payments (id, invoice_id, contact_id, date, amount, currency, exchange_rate, method, reference, notes)
         VALUES (@id, @invoice_id, @contact_id, @date, @amount, @currency, @exchange_rate, @method, @reference, @notes)`).run({
                id,
                invoice_id: input.invoice_id,
                contact_id: invoice?.contact_id ?? null,
                date: input.date,
                amount: input.amount,
                currency: input.currency,
                exchange_rate: input.exchange_rate,
                method: input.method,
                reference: input.reference ?? null,
                notes: input.notes ?? null
            });
            recalcInvoice(db, input.invoice_id);
        });
        tx();
        return db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
    });
    ipcMain.handle('payments:delete', (_e, companyId, id) => {
        const db = openCompanyDb(companyId);
        const payment = db.prepare('SELECT * FROM payments WHERE id = ?').get(id);
        const tx = db.transaction(() => {
            db.prepare('DELETE FROM payments WHERE id = ?').run(id);
            if (payment?.invoice_id)
                recalcInvoice(db, payment.invoice_id);
        });
        tx();
        return true;
    });
}
