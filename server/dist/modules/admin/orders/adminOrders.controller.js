import { Order } from '../../../models/Order.js';
import { Invoice } from '../../../models/Invoice.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { escapeRegex } from '../../../utils/security.js';
import { recordAuditLog } from '../../../middleware/auditLog.js';
import { fulfillPaidOrder, renderInvoicePdfById } from '../../orders/orders.service.js';
import { parsePaging } from '../admin.utils.js';
export const listAdminOrders = asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const status = String(req.query.status || '').trim();
    const filter = {};
    if (status && status !== 'all')
        filter.paymentStatus = status;
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ orderNumber: rx }, { 'billingDetails.name': rx }, { 'billingDetails.email': rx }];
    }
    const [orders, totalCount] = await Promise.all([
        Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Order.countDocuments(filter),
    ]);
    const invoices = await Invoice.find({ orderId: { $in: orders.map((o) => o._id) } })
        .select('orderId invoiceNumber')
        .lean();
    const invMap = new Map(invoices.map((i) => [String(i.orderId), i]));
    return res.status(200).json({
        success: true,
        data: orders.map((o) => ({
            ...o,
            invoiceId: invMap.get(String(o._id))?._id ? String(invMap.get(String(o._id))._id) : null,
            invoiceNumber: invMap.get(String(o._id))?.invoiceNumber || null,
        })),
        totalCount,
        page,
        limit,
    });
});
export const getAdminOrder = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).lean();
    if (!order)
        throw AppError.notFound('Order not found.');
    const invoice = await Invoice.findOne({ orderId: order._id }).lean();
    return res.status(200).json({ success: true, data: { ...order, invoice } });
});
export const markAdminOrderPaid = asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id);
    if (!order)
        throw AppError.notFound('Order not found.');
    const { order: paidOrder, invoice } = await fulfillPaidOrder(order, {
        paymentReference: req.body.paymentReference,
        provider: 'manual',
        adminId: req.admin.id,
    });
    await recordAuditLog(req, {
        action: 'order.mark_paid',
        entityType: 'order',
        entityId: String(order._id),
        summary: `Manually marked order ${order.orderNumber} as paid`,
    });
    return res.status(200).json({
        success: true,
        message: 'Order marked as paid. eBook unlocked and invoice generated.',
        data: {
            order: paidOrder,
            invoiceId: String(invoice._id),
            invoiceNumber: invoice.invoiceNumber,
        },
    });
});
export const exportAdminInvoicePdf = asyncHandler(async (req, res) => {
    const { buffer, filename } = await renderInvoicePdfById(String(req.params.id));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.end(buffer);
});
//# sourceMappingURL=adminOrders.controller.js.map