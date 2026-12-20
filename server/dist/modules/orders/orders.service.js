import { Invoice } from '../../models/Invoice.js';
import { Book } from '../../models/Book.js';
import { ReadingList } from '../../models/ReadingList.js';
import { RevenueEntry } from '../../models/RevenueEntry.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { getNextSequence } from '../../models/Counter.js';
import { calculateRoyaltyMinor } from '../../utils/money.js';
import { generateInvoicePdfBuffer } from '../../utils/invoicePdf.js';
import { sendNotificationEmail } from '../../config/mailer.js';
import { getEnv } from '../../config/env.js';
/**
 * Transitions an order to `paid`, grants permanent eBook library access,
 * creates an immutable sequential Invoice, records an automatic RevenueEntry
 * (deduplicated via unique `orderId`), and emails the buyer.
 */
export async function fulfillPaidOrder(order, options = {}) {
    const alreadyPaid = order.paymentStatus === 'paid';
    const settings = await getOrCreateSiteSettings();
    if (!alreadyPaid) {
        order.paymentStatus = 'paid';
        order.paidAt = new Date();
        if (options.paymentReference)
            order.providerPaymentId = options.paymentReference;
        if (options.provider)
            order.paymentProvider = options.provider;
        if (options.adminId)
            order.adminFulfilledBy = options.adminId;
        await order.save();
    }
    // Ensure immutable invoice exists
    let invoice = await Invoice.findOne({ orderId: order._id });
    if (!invoice) {
        const invoiceNumber = await getNextSequence('BW-INV', 'invoice');
        invoice = await Invoice.create({
            invoiceNumber,
            orderId: order._id,
            orderNumber: order.orderNumber,
            userId: order.userId,
            issuedAt: order.paidAt || new Date(),
            currency: order.currency,
            sellerSnapshot: {
                legalName: settings.sellerLegalName,
                email: settings.sellerEmail,
                address: settings.sellerAddress,
                gstin: settings.sellerGstin,
            },
            buyerSnapshot: { ...order.billingDetails },
            lineItems: order.items.map((it) => ({
                title: it.titleSnapshot,
                author: it.authorSnapshot,
                quantity: it.quantity,
                unitPriceMinor: it.unitPriceMinor,
            })),
            subtotalMinor: order.subtotalMinor,
            taxLabel: order.taxLabel,
            taxRatePercent: order.taxRatePercent,
            taxAmountMinor: order.taxAmountMinor,
            discountMinor: order.discountMinor,
            totalMinor: order.totalMinor,
            paymentReference: order.providerPaymentId || (order.totalMinor === 0 ? 'FREE-EDITION' : 'MANUAL'),
            status: 'issued',
        });
    }
    const periodMonth = (order.paidAt || new Date()).toISOString().slice(0, 7);
    for (const item of order.items) {
        // 1. Grant permanent eBook ownership in reading list
        await ReadingList.findOneAndUpdate({ userId: order.userId, bookId: item.bookId }, { $set: { isOwned: true } }, { upsert: true });
        // 2. Increment purchase count & auto-log revenue entry for paid orders
        if (!alreadyPaid) {
            await Book.updateOne({ _id: item.bookId }, { $inc: { purchaseCount: item.quantity } });
            if (item.unitPriceMinor > 0) {
                const bookDoc = await Book.findById(item.bookId)
                    .select('authorRef royaltyRatePercent')
                    .lean();
                if (bookDoc?.authorRef) {
                    const royaltyRate = bookDoc.royaltyRatePercent ?? settings.defaultRoyaltyPercent;
                    const grossMinor = item.unitPriceMinor * item.quantity;
                    await RevenueEntry.updateOne({ orderId: order._id }, {
                        $setOnInsert: {
                            authorId: bookDoc.authorRef,
                            bookId: item.bookId,
                            periodMonth,
                            channel: 'bookweave_pdf',
                            source: 'order_auto',
                            orderId: order._id,
                            unitsSold: item.quantity,
                            currency: order.currency,
                            grossAmountMinor: grossMinor,
                            platformFeeMinor: Math.max(0, grossMinor - calculateRoyaltyMinor(grossMinor, royaltyRate)),
                            royaltyRatePercent: royaltyRate,
                            royaltyAmountMinor: calculateRoyaltyMinor(grossMinor, royaltyRate),
                            status: 'accrued',
                            notes: `Auto-recorded from order ${order.orderNumber}`,
                        },
                    }, { upsert: true });
                }
            }
        }
    }
    if (!alreadyPaid) {
        sendNotificationEmail({
            to: order.billingDetails.email,
            subject: `Your BookWeave Order ${order.orderNumber} is Ready`,
            greeting: `Dear ${order.billingDetails.name},`,
            heading: 'Your digital book is now in your library.',
            bodyParagraph: `Thank you for your order (${order.orderNumber}). Your invoice (${invoice.invoiceNumber}) is ready to download, and you can start reading online right away.`,
            highlightLabel: 'Invoice Number',
            highlightValue: invoice.invoiceNumber,
            ctaLabel: 'Open My Library',
            ctaUrl: `${getEnv().normalizedSiteUrl}/library`,
        }).catch(() => { });
    }
    return { order, invoice };
}
export async function renderInvoicePdfById(invoiceId) {
    const invoice = await Invoice.findById(invoiceId).lean();
    if (!invoice)
        throw new Error('INVOICE_NOT_FOUND');
    const buffer = await generateInvoicePdfBuffer({
        invoiceNumber: invoice.invoiceNumber,
        orderNumber: invoice.orderNumber,
        issuedAt: invoice.issuedAt,
        status: invoice.status,
        currency: invoice.currency,
        paymentReference: invoice.paymentReference,
        seller: invoice.sellerSnapshot,
        buyer: invoice.buyerSnapshot,
        items: invoice.lineItems,
        subtotalMinor: invoice.subtotalMinor,
        taxLabel: invoice.taxLabel,
        taxRatePercent: invoice.taxRatePercent,
        taxAmountMinor: invoice.taxAmountMinor,
        discountMinor: invoice.discountMinor,
        totalMinor: invoice.totalMinor,
    });
    return { buffer, filename: `${invoice.invoiceNumber}.pdf` };
}
//# sourceMappingURL=orders.service.js.map