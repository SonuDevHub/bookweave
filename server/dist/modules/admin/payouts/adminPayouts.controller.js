import { Payout } from '../../../models/Payout.js';
import { Author } from '../../../models/Author.js';
import { RevenueEntry } from '../../../models/RevenueEntry.js';
import { getNextSequence } from '../../../models/Counter.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { escapeRegex } from '../../../utils/security.js';
import { recordAuditLog } from '../../../middleware/auditLog.js';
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
    payout.status = req.body.status;
    if (req.body.reference !== undefined)
        payout.reference = req.body.reference;
    if (req.body.notes !== undefined)
        payout.notes = req.body.notes;
    if (req.body.status === 'paid' && !payout.paidAt)
        payout.paidAt = new Date();
    await payout.save();
    if (req.body.status === 'paid') {
        await RevenueEntry.updateMany({ payoutId: payout._id }, { $set: { status: 'paid' } });
    }
    return res.status(200).json({ success: true, message: 'Payout updated.', data: payout });
});
//# sourceMappingURL=adminPayouts.controller.js.map