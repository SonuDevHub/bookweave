import { Payout } from '../../../models/Payout.js';
import { Author } from '../../../models/Author.js';
import { RevenueEntry } from '../../../models/RevenueEntry.js';
import { getNextSequence } from '../../../models/Counter.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { escapeRegex } from '../../../utils/security.js';
import { recordAuditLog } from '../../../middleware/auditLog.js';
import { listActiveAuthorOptions } from '../admin.utils.js';
export const getPayoutAuthorOptions = asyncHandler(async (_req, res) => {
    const data = await listActiveAuthorOptions();
    return res.status(200).json({ success: true, data });
});
export const listAdminPayouts = asyncHandler(async (req, res) => {
    const search = String(req.query.search || req.query.q || '').trim();
    const status = String(req.query.status || '').trim();
    const filter = {};
    if (status && status !== 'all')
        filter.status = status;
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        const matchedAuthors = await Author.find({ name: rx }).select('_id').lean();
        filter.$or = [
            { payoutNumber: rx },
            { periodLabel: rx },
            { reference: rx },
            { notes: rx },
            ...(matchedAuthors.length ? [{ authorId: { $in: matchedAuthors.map((a) => a._id) } }] : []),
        ];
    }
    const payouts = await Payout.find(filter)
        .sort({ createdAt: -1 })
        .populate('authorId', 'name payoutDetails userId')
        .lean();
    return res.status(200).json({ success: true, data: payouts, totalCount: payouts.length });
});
export const createAdminPayout = asyncHandler(async (req, res) => {
    const authorExists = await Author.exists({ _id: req.body.authorId, isDeleted: { $ne: true } });
    if (!authorExists)
        throw AppError.badRequest('Selected author does not exist.');
    const payoutNumber = await getNextSequence('BW-PAY', 'payout');
    const payout = await Payout.create({
        payoutNumber,
        authorId: req.body.authorId,
        periodLabel: req.body.periodLabel,
        currency: req.body.currency,
        amountMinor: req.body.amountMinor,
        method: req.body.method,
        reference: req.body.reference,
        status: req.body.status,
        paidAt: req.body.status === 'paid' ? new Date() : null,
        notes: req.body.notes,
        processedByAdminId: req.admin.id,
    });
    if (req.body.revenueEntryIds.length > 0) {
        await RevenueEntry.updateMany({ _id: { $in: req.body.revenueEntryIds } }, {
            $set: {
                payoutId: payout._id,
                status: req.body.status === 'paid' ? 'paid' : 'included_in_payout',
            },
        });
    }
    await recordAuditLog(req, {
        action: 'payout.create',
        entityType: 'payout',
        entityId: String(payout._id),
        summary: `Created payout ${payoutNumber}`,
    });
    return res.status(201).json({ success: true, message: 'Payout recorded.', data: payout });
});
export const updateAdminPayout = asyncHandler(async (req, res) => {
    const payout = await Payout.findById(req.params.id);
    if (!payout)
        throw AppError.notFound('Payout not found.');
    const before = payout.toObject();
    if (req.body.authorId !== undefined) {
        const authorExists = await Author.exists({ _id: req.body.authorId, isDeleted: { $ne: true } });
        if (!authorExists)
            throw AppError.badRequest('Selected author does not exist.');
        payout.authorId = req.body.authorId;
    }
    if (req.body.periodLabel !== undefined)
        payout.periodLabel = req.body.periodLabel;
    if (req.body.currency !== undefined)
        payout.currency = req.body.currency;
    if (req.body.amountMinor !== undefined)
        payout.amountMinor = req.body.amountMinor;
    if (req.body.method !== undefined)
        payout.method = req.body.method;
    if (req.body.reference !== undefined)
        payout.reference = req.body.reference;
    if (req.body.notes !== undefined)
        payout.notes = req.body.notes;
    if (req.body.status !== undefined) {
        payout.status = req.body.status;
        if (req.body.status === 'paid' && !payout.paidAt)
            payout.paidAt = new Date();
        if (req.body.status !== 'paid')
            payout.paidAt = null;
    }
    await payout.save();
    if (req.body.status === 'paid') {
        await RevenueEntry.updateMany({ payoutId: payout._id }, { $set: { status: 'paid' } });
    }
    else if (req.body.status && before.status === 'paid') {
        await RevenueEntry.updateMany({ payoutId: payout._id }, { $set: { status: 'included_in_payout' } });
    }
    await recordAuditLog(req, {
        action: 'payout.update',
        entityType: 'payout',
        entityId: String(payout._id),
        summary: `Updated payout ${payout.payoutNumber}`,
        before,
        after: req.body,
    });
    return res.status(200).json({ success: true, message: 'Payout updated.', data: payout });
});
export const deleteAdminPayout = asyncHandler(async (req, res) => {
    const payout = await Payout.findById(req.params.id);
    if (!payout)
        throw AppError.notFound('Payout not found.');
    if (payout.status === 'paid') {
        throw AppError.badRequest('Paid payouts cannot be deleted.');
    }
    await RevenueEntry.updateMany({ payoutId: payout._id }, { $set: { payoutId: null, status: 'accrued' } });
    await payout.deleteOne();
    await recordAuditLog(req, {
        action: 'payout.delete',
        entityType: 'payout',
        entityId: String(req.params.id),
        summary: `Deleted payout ${payout.payoutNumber}`,
    });
    return res.status(200).json({ success: true, message: 'Payout deleted.' });
});
//# sourceMappingURL=adminPayouts.controller.js.map