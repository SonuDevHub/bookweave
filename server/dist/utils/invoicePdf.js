import PDFDocument from 'pdfkit';
import { formatMoney } from './money.js';
export function generateInvoicePdfBuffer(data) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 48, size: 'A4' });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
        const primary = '#5e7f49';
        const ink = '#263329';
        const muted = '#68736b';
        const border = '#e5e7e3';
        const cream = '#f7eedc';
        // Header band
        doc.rect(0, 0, doc.page.width, 108).fill(cream);
        doc.fillColor(primary).font('Helvetica-Bold').fontSize(24).text('BookWeave', 48, 36);
        doc
            .fillColor(muted)
            .font('Helvetica')
            .fontSize(9.5)
            .text(data.seller.legalName, 48, 66)
            .text(data.seller.email, 48, 80);
        doc
            .fillColor(ink)
            .font('Helvetica-Bold')
            .fontSize(18)
            .text('INVOICE', 380, 36, { align: 'right', width: 167 });
        doc
            .fillColor(muted)
            .font('Helvetica')
            .fontSize(9.5)
            .text(`Invoice #: ${data.invoiceNumber}`, 360, 62, { align: 'right', width: 187 })
            .text(`Order #: ${data.orderNumber}`, 360, 76, { align: 'right', width: 187 })
            .text(`Date: ${new Date(data.issuedAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })}`, 360, 90, { align: 'right', width: 187 });
        let y = 136;
        // Seller & Buyer blocks
        doc.fillColor(primary).font('Helvetica-Bold').fontSize(9).text('FROM', 48, y);
        doc.fillColor(primary).font('Helvetica-Bold').fontSize(9).text('BILL TO', 310, y);
        y += 16;
        doc
            .fillColor(ink)
            .font('Helvetica-Bold')
            .fontSize(10.5)
            .text(data.seller.legalName, 48, y)
            .font('Helvetica')
            .fontSize(9.5)
            .fillColor(muted);
        if (data.seller.address)
            doc.text(data.seller.address, 48, y + 15, { width: 220 });
        if (data.seller.gstin)
            doc.text(`GSTIN: ${data.seller.gstin}`, 48, y + 48);
        doc
            .fillColor(ink)
            .font('Helvetica-Bold')
            .fontSize(10.5)
            .text(data.buyer.name, 310, y)
            .font('Helvetica')
            .fontSize(9.5)
            .fillColor(muted)
            .text(data.buyer.email, 310, y + 15);
        const buyerAddr = [
            data.buyer.addressLine1,
            data.buyer.city,
            data.buyer.state,
            data.buyer.postalCode,
            data.buyer.country,
        ]
            .filter(Boolean)
            .join(', ');
        if (buyerAddr)
            doc.text(buyerAddr, 310, y + 29, { width: 235 });
        if (data.buyer.gstin)
            doc.text(`GSTIN: ${data.buyer.gstin}`, 310, y + 60);
        y = 240;
        // Status pill line
        doc
            .fillColor(ink)
            .font('Helvetica-Bold')
            .fontSize(9.5)
            .text(`Status: ${data.status.toUpperCase()}`, 48, y);
        if (data.paymentReference) {
            doc
                .fillColor(muted)
                .font('Helvetica')
                .fontSize(9.5)
                .text(`Payment Ref: ${data.paymentReference}`, 220, y);
        }
        y += 28;
        // Table header
        doc.rect(48, y, 499, 28).fill(cream);
        doc.fillColor(ink).font('Helvetica-Bold').fontSize(9.5);
        doc.text('Description', 58, y + 9, { width: 290 });
        doc.text('Qty', 360, y + 9, { width: 45, align: 'center' });
        doc.text('Amount', 420, y + 9, { width: 117, align: 'right' });
        y += 34;
        // Line items
        for (const item of data.items) {
            doc.fillColor(ink).font('Helvetica-Bold').fontSize(10).text(item.title, 58, y, { width: 290 });
            doc
                .fillColor(muted)
                .font('Helvetica')
                .fontSize(9)
                .text(`by ${item.author} — Digital Edition (PDF)`, 58, y + 14, { width: 290 });
            doc.fillColor(ink).font('Helvetica').fontSize(10).text(String(item.quantity), 360, y + 4, {
                width: 45,
                align: 'center',
            });
            doc
                .fillColor(ink)
                .font('Helvetica')
                .fontSize(10)
                .text(formatMoney(item.unitPriceMinor * item.quantity, data.currency), 420, y + 4, {
                width: 117,
                align: 'right',
            });
            y += 42;
            doc.moveTo(48, y - 6).lineTo(547, y - 6).strokeColor(border).stroke();
        }
        // Totals
        y += 14;
        const drawRow = (label, val, bold = false) => {
            doc
                .fillColor(bold ? ink : muted)
                .font(bold ? 'Helvetica-Bold' : 'Helvetica')
                .fontSize(bold ? 11.5 : 9.5)
                .text(label, 330, y, { width: 100, align: 'right' });
            doc
                .fillColor(ink)
                .font(bold ? 'Helvetica-Bold' : 'Helvetica')
                .fontSize(bold ? 11.5 : 9.5)
                .text(val, 435, y, { width: 102, align: 'right' });
            y += bold ? 24 : 18;
        };
        drawRow('Subtotal', formatMoney(data.subtotalMinor, data.currency));
        if (data.discountMinor > 0) {
            drawRow('Discount', `-${formatMoney(data.discountMinor, data.currency)}`);
        }
        if (data.taxAmountMinor > 0) {
            drawRow(`${data.taxLabel || 'Tax'} (${data.taxRatePercent}%)`, formatMoney(data.taxAmountMinor, data.currency));
        }
        doc.moveTo(335, y - 4).lineTo(547, y - 4).strokeColor(primary).stroke();
        y += 4;
        drawRow('Total', formatMoney(data.totalMinor, data.currency), true);
        // Footer note
        const footY = doc.page.height - 96;
        doc.moveTo(48, footY).lineTo(547, footY).strokeColor(border).stroke();
        doc
            .fillColor(muted)
            .font('Helvetica')
            .fontSize(8.5)
            .text('This is a computer-generated invoice issued by BookWeave (https://thebookweave.com). No physical signature is required.', 48, footY + 12, { align: 'center', width: 499 })
            .text(`© ${new Date().getFullYear()} BookWeave Publishing`, 48, footY + 28, {
            align: 'center',
            width: 499,
        });
        doc.end();
    });
}
//# sourceMappingURL=invoicePdf.js.map