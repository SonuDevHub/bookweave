import { Book } from '../../models/Book.js';
import { Order } from '../../models/Order.js';
import { Invoice } from '../../models/Invoice.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { getNextSequence } from '../../models/Counter.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { resolveBookPrices } from '../books/books.service.js';
import { getPaymentAdapter } from './payment.provider.js';
import { fulfillPaidOrder, renderInvoicePdfById } from './orders.service.js';
import { sendNotificationEmail } from '../../config/mailer.js';
import { getEnv } from '../../config/env.js';
export const createOrder = asyncHandler(async (req, res) => {
    const { bookId, currency, billingDetails, idempotencyKey, notes } = req.body;
    if (idempotencyKey) {
        const existing = await Order.findOne({ idempotencyKey, userId: req.user.id }).lean();
        if (existing) {
            const inv = await Invoice.findOne({ orderId: existing._id }).select('invoiceNumber').lean();
            return res.status(200).json({
                success: true,
                message: 'Order retrieved.',
                data: {
                    order: existing,
                    invoiceId: inv ? String(inv._id) : null,
                    invoiceNumber: inv?.invoiceNumber || null,
                },
            });
        }
    }
    const [book, settings] = await Promise.all([
        Book.findOne({ _id: bookId, isPublished: true }).lean(),
        getOrCreateSiteSettings(),
    ]);
    if (!book)
        throw AppError.notFound('Book not found or not available for purchase.');
    const alreadyPaid = await Order.findOne({
        userId: req.user.id,
        'items.bookId': book._id,
        paymentStatus: 'paid',
    }).lean();
    if (alreadyPaid) {
        return res.status(200).json({
            success: true,
            alreadyOwned: true,
            message: 'You already own this book. Opening your library.',
            data: { order: alreadyPaid },
        });
    }
    const prices = resolveBookPrices(book, settings.exchangeRates);
    const unitPriceMinor = prices[currency] ?? prices.INR;
    const isFreeOrder = book.isFree || unitPriceMinor <= 0;
    const subtotalMinor = isFreeOrder ? 0 : unitPriceMinor;
    const taxRatePercent = !isFreeOrder && settings.taxEnabled ? settings.taxRatePercent : 0;
    const taxAmountMinor = Math.round((subtotalMinor * taxRatePercent) / 100);
    const totalMinor = subtotalMinor + taxAmountMinor;
    const orderNumber = await getNextSequence('BW-ORD', 'order');
    const rateToINR = currency === 'INR'
        ? 1
        : 1 / (settings.exchangeRates[currency] || 1);
    const order = await Order.create({
        orderNumber,
        userId: req.user.id,
        items: [
            {
                bookId: book._id,
                titleSnapshot: book.title,
                authorSnapshot: book.author,
                slugSnapshot: book.slug || String(book._id),
                unitPriceMinor: subtotalMinor,
                currency,
                quantity: 1,
            },
        ],
        currency,
        exchangeRateToINR: rateToINR,
        subtotalMinor,
        taxLabel: settings.taxLabel || 'GST',
        taxRatePercent,
        taxAmountMinor,
        discountMinor: 0,
        totalMinor,
        billingDetails,
        paymentProvider: isFreeOrder ? 'free' : settings.paymentMode,
        paymentStatus: isFreeOrder ? 'pending_payment' : 'reserved',
        idempotencyKey: idempotencyKey || undefined,
        notes,
    });
    if (isFreeOrder) {
        const { order: paidOrder, invoice } = await fulfillPaidOrder(order, {
            provider: 'free',
            paymentReference: 'FREE-EDITION',
        });
        return res.status(201).json({
            success: true,
            message: 'Book added to your library!',
            data: {
                order: paidOrder,
                invoiceId: String(invoice._id),
                invoiceNumber: invoice.invoiceNumber,
                paymentPayload: { mode: 'free' },
            },
        });
    }
    const adapter = getPaymentAdapter(settings.paymentMode);
    const intent = await adapter.createIntent({
        orderNumber,
        amountMinor: totalMinor,
        currency,
        customerEmail: billingDetails.email,
    });
    order.providerOrderId = intent.providerOrderId;
    order.paymentProvider = intent.provider;
    order.paymentStatus = intent.reservedOnly ? 'reserved' : 'pending_payment';
    await order.save();
    const invoiceNumber = await getNextSequence('BW-INV', 'invoice');
    const invoice = await Invoice.create({
        invoiceNumber,
        orderId: order._id,
        orderNumber: order.orderNumber,
        userId: order.userId,
        issuedAt: new Date(),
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
        paymentReference: 'PENDING-PAYMENT',
        status: 'issued',
    });
    sendNotificationEmail({
        to: billingDetails.email,
        subject: `Order Reserved — ${order.orderNumber} | BookWeave`,
        greeting: `Dear ${billingDetails.name},`,
        heading: 'We have reserved your digital book order.',
        bodyParagraph: `Online checkout is currently in launch mode. Your reservation for "${book.title}" has been recorded. Our team will contact you with simple payment instructions to unlock instant access.`,
        highlightLabel: 'Order Number',
        highlightValue: order.orderNumber,
        ctaLabel: 'View My Orders',
        ctaUrl: `${getEnv().normalizedSiteUrl}/library`,
    }).catch(() => { });
    return res.status(201).json({
        success: true,
        message: intent.reservedOnly
            ? 'Order reserved! Online payments are launching soon — your order invoice is ready.'
            : 'Order created. Complete payment to unlock your book.',
        data: {
            order,
            invoiceId: String(invoice._id),
            invoiceNumber: invoice.invoiceNumber,
            paymentPayload: intent.clientPayload,
        },
    });
});
export const listMyOrders = asyncHandler(async (req, res) => {
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    const orderIds = orders.map((o) => o._id);
    const invoices = await Invoice.find({ orderId: { $in: orderIds } })
        .select('orderId invoiceNumber status')
        .lean();
    const invMap = new Map(invoices.map((i) => [String(i.orderId), i]));
    const data = orders.map((o) => {
        const inv = invMap.get(String(o._id));
        return {
            id: String(o._id),
            orderNumber: o.orderNumber,
            items: o.items,
            currency: o.currency,
            subtotalMinor: o.subtotalMinor,
            taxAmountMinor: o.taxAmountMinor,
            totalMinor: o.totalMinor,
            paymentProvider: o.paymentProvider,
            paymentStatus: o.paymentStatus,
            paidAt: o.paidAt,
            createdAt: o.createdAt,
            invoiceId: inv ? String(inv._id) : null,
            invoiceNumber: inv?.invoiceNumber || null,
        };
    });
    return res.status(200).json({ success: true, data });
});
export const cancelMyOrder = asyncHandler(async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user.id });
    if (!order)
        throw AppError.notFound('Order not found.');
    if (!['reserved', 'pending_payment'].includes(order.paymentStatus)) {
        throw AppError.badRequest('Only unpaid or reserved orders can be cancelled.');
    }
    order.paymentStatus = 'cancelled';
    await order.save();
    await Invoice.updateOne({ orderId: order._id }, { $set: { status: 'void' } });
    return res.status(200).json({ success: true, message: 'Order cancelled.' });
});
export const downloadMyInvoicePdf = asyncHandler(async (req, res) => {
    const invoiceId = String(req.params.id);
    if (!/^[a-fA-F0-9]{24}$/.test(invoiceId))
        throw AppError.badRequest('Invalid invoice id.');
    const invoice = await Invoice.findOne({ _id: invoiceId, userId: req.user.id })
        .select('_id')
        .lean();
    if (!invoice)
        throw AppError.notFound('Invoice not found.');
    const { buffer, filename } = await renderInvoicePdfById(invoiceId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(buffer);
});
export const handlePaymentWebhook = asyncHandler(async (req, res) => {
    const provider = String(req.params.provider);
    if (provider !== 'razorpay' && provider !== 'stripe') {
        throw AppError.notFound('Unknown webhook provider.');
    }
    const adapter = getPaymentAdapter(provider);
    const sig = String(req.headers['x-razorpay-signature'] || req.headers['stripe-signature'] || '');
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    if (!adapter.verifyWebhookSignature(rawBody, sig)) {
        throw AppError.unauthorized('Invalid webhook signature.');
    }
    return res.status(200).json({ received: true });
});
//# sourceMappingURL=orders.controller.js.map