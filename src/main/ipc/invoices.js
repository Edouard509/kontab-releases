import { ipcMain } from 'electron';
import { randomUUID } from 'crypto';
import { openCompanyDb } from '../db/company';
function computeTotals(db, items) {
    const taxRates = db.prepare('SELECT * FROM tax_rates').all();
    const taxMap = new Map(taxRates.map((t) => [t.id, t.rate]));
    let subtotal = 0;
    let taxAmount = 0;
    const lineAmounts = [];
    for (const item of items) {
        const lineAmount = round2(item.quantity * item.unit_price);
        lineAmounts.push(lineAmount);
        subtotal += lineAmount;
        if (item.tax_rate_id) {
            const rate = taxMap.get(item.tax_rate_id) ?? 0;
            taxAmount += round2(lineAmount * (rate / 100));
        }
    }
    subtotal = round2(subtotal);
    taxAmount = round2(taxAmount);
    const total = round2(subtotal + taxAmount);
    return { subtotal, taxAmount, total, lineAmounts };
}
function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
}
function deriveStatus(total, amountPaid, dueDate, explicit) {
    if (explicit === 'draft' || explicit === 'void')
        return explicit;
    if (amountPaid >= total && total > 0)
        return 'paid';
    if (amountPaid > 0 && amountPaid < total)
        return 'partial';
    if (dueDate && new Date(dueDate).getTime() < Date.now() && amountPaid < total)
        return 'overdue';
    return explicit === 'sent' ? 'sent' : 'sent';
}
function nextInvoiceNumber(db) {
    const prefixRow = db.prepare("SELECT value FROM settings WHERE key = 'invoice_prefix'").get();
    const nextRow = db.prepare("SELECT value FROM settings WHERE key = 'next_invoice_number'").get();
    const prefix = prefixRow?.value ?? 'FAK';
    const next = Number(nextRow?.value ?? '1');
    db.prepare(`INSERT INTO settings (key, value) VALUES ('next_invoice_number', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(String(next + 1));
    return `${prefix}-${String(next).padStart(4, '0')}`;
}
export function refreshOverdueStatuses(db) {
    const today = new Date().toISOString().slice(0, 10);
    db.prepare(`UPDATE invoices SET status = 'overdue', updated_at = datetime('now')
     WHERE status IN ('sent','partial') AND due_date IS NOT NULL AND due_date < ? AND amount_paid < total`).run(today);
}
export function registerInvoiceHandlers() {
    ipcMain.handle('invoices:list', (_e, companyId) => {
        const db = openCompanyDb(companyId);
        refreshOverdueStatuses(db);
        const invoices = db
            .prepare(`SELECT i.*, c.name as contact_name FROM invoices i
         JOIN contacts c ON c.id = i.contact_id
         ORDER BY i.issue_date DESC, i.created_at DESC`)
            .all();
        return invoices;
    });
    ipcMain.handle('invoices:get', (_e, companyId, id) => {
        const db = openCompanyDb(companyId);
        const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
        if (!invoice)
            return undefined;
        const items = db
            .prepare('SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order')
            .all(id);
        const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(invoice.contact_id);
        const payments = db.prepare('SELECT * FROM payments WHERE invoice_id = ? ORDER BY date').all(id);
        const result = { ...invoice, items, contact: contact, payments: payments };
        return result;
    });
    ipcMain.handle('invoices:create', (_e, companyId, input) => {
        const db = openCompanyDb(companyId);
        const { subtotal, taxAmount, total, lineAmounts } = computeTotals(db, input.items);
        const id = randomUUID();
        const number = nextInvoiceNumber(db);
        const status = deriveStatus(total, 0, input.due_date ?? null, input.status);
        const tx = db.transaction(() => {
            db.prepare(`INSERT INTO invoices
         (id, number, contact_id, issue_date, due_date, currency, exchange_rate, subtotal, tax_amount, total, amount_paid, status, notes, terms)
         VALUES (@id, @number, @contact_id, @issue_date, @due_date, @currency, @exchange_rate, @subtotal, @tax_amount, @total, 0, @status, @notes, @terms)`).run({
                id,
                number,
                contact_id: input.contact_id,
                issue_date: input.issue_date,
                due_date: input.due_date ?? null,
                currency: input.currency,
                exchange_rate: input.exchange_rate,
                subtotal,
                tax_amount: taxAmount,
                total,
                status,
                notes: input.notes ?? null,
                terms: input.terms ?? null
            });
            const insertItem = db.prepare(`INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, account_id, tax_rate_id, amount, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            input.items.forEach((item, idx) => {
                insertItem.run(randomUUID(), id, item.description, item.quantity, item.unit_price, item.account_id ?? null, item.tax_rate_id ?? null, lineAmounts[idx], idx);
            });
        });
        tx();
        return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    });
    ipcMain.handle('invoices:update', (_e, companyId, id, input) => {
        const db = openCompanyDb(companyId);
        const existing = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
        const { subtotal, taxAmount, total, lineAmounts } = computeTotals(db, input.items);
        const status = deriveStatus(total, existing.amount_paid, input.due_date ?? null, input.status);
        const tx = db.transaction(() => {
            db.prepare(`UPDATE invoices SET contact_id=@contact_id, issue_date=@issue_date, due_date=@due_date,
           currency=@currency, exchange_rate=@exchange_rate, subtotal=@subtotal, tax_amount=@tax_amount,
           total=@total, status=@status, notes=@notes, terms=@terms, updated_at=datetime('now')
           WHERE id=@id`).run({
                id,
                contact_id: input.contact_id,
                issue_date: input.issue_date,
                due_date: input.due_date ?? null,
                currency: input.currency,
                exchange_rate: input.exchange_rate,
                subtotal,
                tax_amount: taxAmount,
                total,
                status,
                notes: input.notes ?? null,
                terms: input.terms ?? null
            });
            db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);
            const insertItem = db.prepare(`INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, account_id, tax_rate_id, amount, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            input.items.forEach((item, idx) => {
                insertItem.run(randomUUID(), id, item.description, item.quantity, item.unit_price, item.account_id ?? null, item.tax_rate_id ?? null, lineAmounts[idx], idx);
            });
        });
        tx();
        return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    });
    ipcMain.handle('invoices:delete', (_e, companyId, id) => {
        const db = openCompanyDb(companyId);
        const tx = db.transaction(() => {
            db.prepare('DELETE FROM payments WHERE invoice_id = ?').run(id);
            db.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').run(id);
            db.prepare('DELETE FROM invoices WHERE id = ?').run(id);
        });
        tx();
        return true;
    });
    ipcMain.handle('invoices:setStatus', (_e, companyId, id, status) => {
        const db = openCompanyDb(companyId);
        db.prepare("UPDATE invoices SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
        return db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    });
}
export { deriveStatus, round2 };
