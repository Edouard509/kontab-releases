import { ipcMain, dialog, BrowserWindow } from 'electron';
import PDFDocument from 'pdfkit';
import { createWriteStream, existsSync } from 'fs';
import { openCompanyDb } from '../db/company';
import { getCompany } from '../db/registry';
function fmtMoney(n, currency) {
    return `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}
export function registerPdfHandlers() {
    ipcMain.handle('pdf:exportInvoice', async (e, companyId, invoiceId) => {
        const db = openCompanyDb(companyId);
        const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
        if (!invoice)
            throw new Error('Invoice not found');
        const items = db
            .prepare('SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY sort_order')
            .all(invoiceId);
        const contact = db.prepare('SELECT * FROM contacts WHERE id = ?').get(invoice.contact_id);
        const taxRates = db.prepare('SELECT * FROM tax_rates').all();
        const taxMap = new Map(taxRates.map((t) => [t.id, t]));
        const settingsRows = db.prepare('SELECT key, value FROM settings').all();
        const settings = {};
        for (const row of settingsRows)
            settings[row.key] = row.value;
        const companyMeta = getCompany(companyId);
        const win = BrowserWindow.fromWebContents(e.sender);
        const result = await dialog.showSaveDialog(win ?? undefined, {
            title: 'Sove Fakti / Enregistrer la facture',
            defaultPath: `${invoice.number}.pdf`,
            filters: [{ name: 'PDF', extensions: ['pdf'] }]
        });
        if (result.canceled || !result.filePath)
            return undefined;
        const doc = new PDFDocument({ margin: 50, size: 'A4' });
        const stream = createWriteStream(result.filePath);
        doc.pipe(stream);
        const companyName = settings.company_name || companyMeta?.name || 'Antrepriz';
        doc.fontSize(20).fillColor('#136a46').text(companyName, { continued: false });
        doc.fontSize(9).fillColor('#333333');
        if (settings.company_address)
            doc.text(settings.company_address);
        if (settings.company_phone)
            doc.text(`Tel: ${settings.company_phone}`);
        if (settings.company_email)
            doc.text(settings.company_email);
        if (settings.company_tax_id)
            doc.text(`NIF/Tax ID: ${settings.company_tax_id}`);
        doc.moveDown(1.5);
        doc.fontSize(16).fillColor('#000000').text(`FACTURE / FAKTI  ${invoice.number}`, { align: 'right' });
        doc.fontSize(9).fillColor('#555555');
        doc.text(`Dat / Date: ${invoice.issue_date}`, { align: 'right' });
        if (invoice.due_date)
            doc.text(`Delè / Échéance: ${invoice.due_date}`, { align: 'right' });
        doc.text(`Statu / Statut: ${invoice.status.toUpperCase()}`, { align: 'right' });
        doc.moveDown(1);
        doc.fontSize(10).fillColor('#000000').text('Bòdwo pou / Facturé à:', { underline: true });
        doc.fontSize(10).text(contact?.name ?? '');
        if (contact?.address)
            doc.text(contact.address);
        if (contact?.city)
            doc.text(contact.city);
        if (contact?.email)
            doc.text(contact.email);
        if (contact?.tax_id)
            doc.text(`NIF: ${contact.tax_id}`);
        doc.moveDown(1.5);
        const tableTop = doc.y;
        const col = { desc: 50, qty: 300, price: 360, tax: 440, amount: 490 };
        doc.fontSize(9).fillColor('#ffffff');
        doc.rect(50, tableTop, 500, 20).fill('#136a46');
        doc.fillColor('#ffffff');
        doc.text('Deskripsyon', col.desc + 5, tableTop + 5);
        doc.text('Kantite', col.qty, tableTop + 5);
        doc.text('Pri', col.price, tableTop + 5);
        doc.text('Taks', col.tax, tableTop + 5);
        doc.text('Total', col.amount, tableTop + 5);
        let y = tableTop + 25;
        doc.fillColor('#000000').fontSize(9);
        for (const item of items) {
            const taxRate = item.tax_rate_id ? taxMap.get(item.tax_rate_id) : undefined;
            doc.text(item.description, col.desc + 5, y, { width: 240 });
            doc.text(String(item.quantity), col.qty, y);
            doc.text(item.unit_price.toFixed(2), col.price, y);
            doc.text(taxRate ? `${taxRate.rate}%` : '-', col.tax, y);
            doc.text(item.amount.toFixed(2), col.amount, y);
            y += 20;
        }
        doc.moveTo(50, y).lineTo(550, y).strokeColor('#cccccc').stroke();
        y += 10;
        doc.fontSize(10);
        doc.text('Sou Total / Sous-total:', col.tax - 60, y);
        doc.text(fmtMoney(invoice.subtotal, invoice.currency), col.amount, y);
        y += 16;
        doc.text('Taks / Taxe:', col.tax - 60, y);
        doc.text(fmtMoney(invoice.tax_amount, invoice.currency), col.amount, y);
        y += 16;
        doc.fontSize(12).fillColor('#136a46');
        doc.text('TOTAL:', col.tax - 60, y);
        doc.text(fmtMoney(invoice.total, invoice.currency), col.amount, y);
        y += 18;
        doc.fontSize(9).fillColor('#555555');
        doc.text('Peye / Payé:', col.tax - 60, y);
        doc.text(fmtMoney(invoice.amount_paid, invoice.currency), col.amount, y);
        y += 16;
        doc.fontSize(10).fillColor('#000000');
        doc.text('Rès pou peye / Solde dû:', col.tax - 60, y);
        doc.text(fmtMoney(invoice.total - invoice.amount_paid, invoice.currency), col.amount, y);
        if (invoice.notes) {
            y += 40;
            doc.fontSize(9).fillColor('#555555').text('Nòt / Notes:', 50, y);
            doc.text(invoice.notes, 50, y + 12, { width: 500 });
        }
        if (invoice.terms) {
            y += 60;
            doc.fontSize(9).fillColor('#555555').text('Kondisyon / Conditions:', 50, y);
            doc.text(invoice.terms, 50, y + 12, { width: 500 });
        }
        doc.end();
        await new Promise((resolve) => stream.on('finish', () => resolve()));
        return existsSync(result.filePath) ? result.filePath : undefined;
    });
}
