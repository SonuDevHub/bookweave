import { RevenueEntry } from '../../../models/RevenueEntry.js';
import { Author } from '../../../models/Author.js';
import { Book } from '../../../models/Book.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { escapeCsvCell, escapeRegex } from '../../../utils/security.js';
import { calculateRoyaltyMinor } from '../../../utils/money.js';
import { recordAuditLog } from '../../../middleware/auditLog.js';
import { listActiveAuthorOptions, parsePaging } from '../admin.utils.js';
export const getRevenueAuthorOptions = asyncHandler(async (_req, res) => {
    const data = await listActiveAuthorOptions();
    return res.status(200).json({ success: true, data });
});
export const listAdminRevenue = asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const authorId = String(req.query.authorId || '').trim();
    const periodMonth = String(req.query.periodMonth || '').trim();
    const status = String(req.query.status || '').trim();
    const channel = String(req.query.channel || '').trim();
    const filter = {};
    if (authorId && /^[a-fA-F0-9]{24}$/.test(authorId))
        filter.authorId = authorId;
    if (periodMonth)
        filter.periodMonth = periodMonth;
    if (status && status !== 'all')
        filter.status = status;
    if (channel && channel !== 'all')
        filter.channel = channel;
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        const [matchedAuthors, matchedBooks] = await Promise.all([
            Author.find({ name: rx }).select('_id').lean(),
            Book.find({ title: rx }).select('_id').lean(),
        ]);
        filter.$or = [
            { notes: rx },
            { periodMonth: rx },
            ...(matchedAuthors.length ? [{ authorId: { $in: matchedAuthors.map((a) => a._id) } }] : []),
            ...(matchedBooks.length ? [{ bookId: { $in: matchedBooks.map((b) => b._id) } }] : []),
        ];
    }
    const [entries, totalCount] = await Promise.all([
        RevenueEntry.find(filter)
            .sort({ periodMonth: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('authorId', 'name')
            .populate('bookId', 'title')
            .lean(),
        RevenueEntry.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: entries, totalCount, page, limit });
});
export const exportAdminRevenueCsv = asyncHandler(async (_req, res) => {
    const rows = await RevenueEntry.find()
        .sort({ periodMonth: -1 })
        .populate('authorId', 'name')
        .populate('bookId', 'title')
        .lean();
    const header = [
        'Month',
        'Author',
        'Book',
        'Channel',
        'Source',
        'Units',
        'Currency',
        'Gross',
        'Royalty %',
        'Royalty Amount',
        'Status',
        'Notes',
    ];
    const csv = [
        header.map(escapeCsvCell).join(','),
        ...rows.map((r) => [
            r.periodMonth,
            r.authorId?.name || '',
            r.bookId?.title || '',
            r.channel,
            r.source,
            r.unitsSold,
            r.currency,
            (r.grossAmountMinor / 100).toFixed(2),
            r.royaltyRatePercent,
            (r.royaltyAmountMinor / 100).toFixed(2),
            r.status,
            r.notes,
        ]
            .map(escapeCsvCell)
            .join(',')),
    ].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bookweave-revenue.csv"');
    res.send('\uFEFF' + csv);
});
export const getAdminRevenue = asyncHandler(async (req, res) => {
    const entry = await RevenueEntry.findById(req.params.id)
        .populate('authorId', 'name slug')
        .populate('bookId', 'title slug')
        .populate('payoutId', 'payoutNumber status')
        .lean();
    if (!entry)
        throw AppError.notFound('Revenue entry not found.');
    return res.status(200).json({ success: true, data: entry });
});
export const createAdminRevenue = asyncHandler(async (req, res) => {
    const data = req.body;
    const [authorExists, bookExists] = await Promise.all([
        Author.exists({ _id: data.authorId, isDeleted: { $ne: true } }),
        Book.exists({ _id: data.bookId }),
    ]);
    if (!authorExists)
        throw AppError.badRequest('Selected author does not exist.');
    if (!bookExists)
        throw AppError.badRequest('Selected book does not exist.');
    const royaltyMinor = typeof data.royaltyAmountMinor === 'number'
        ? data.royaltyAmountMinor
        : calculateRoyaltyMinor(data.grossAmountMinor, data.royaltyRatePercent);
    // Note: `orderId` is intentionally omitted on manual entries (not `null`)
    // so partial unique index `{ orderId: { $type: 'objectId' } }` ignores it.
    const entry = await RevenueEntry.create({
        authorId: data.authorId,
        bookId: data.bookId,
        periodMonth: data.periodMonth,
        channel: data.channel,
        unitsSold: data.unitsSold,
        currency: data.currency,
        grossAmountMinor: data.grossAmountMinor,
        royaltyRatePercent: data.royaltyRatePercent,
        royaltyAmountMinor: royaltyMinor,
        platformFeeMinor: Math.max(0, data.grossAmountMinor - royaltyMinor),
        status: data.status,
        notes: data.notes,
        source: 'manual_admin',
        enteredByAdminId: req.admin.id,
    });
    await recordAuditLog(req, {
        action: 'revenue.create',
        entityType: 'revenue',
        entityId: String(entry._id),
        summary: `Added revenue entry (${data.periodMonth}, ${data.channel}, units: ${data.unitsSold})`,
        after: data,
    });
    return res.status(201).json({ success: true, message: 'Revenue entry added.', data: entry });
});
export const updateAdminRevenue = asyncHandler(async (req, res) => {
    const entry = await RevenueEntry.findById(req.params.id);
    if (!entry)
        throw AppError.notFound('Revenue entry not found.');
    const before = entry.toObject();
    if (req.body.authorId) {
        const ok = await Author.exists({ _id: req.body.authorId, isDeleted: { $ne: true } });
        if (!ok)
            throw AppError.badRequest('Selected author does not exist.');
    }
    if (req.body.bookId) {
        const ok = await Book.exists({ _id: req.body.bookId });
        if (!ok)
            throw AppError.badRequest('Selected book does not exist.');
    }
    Object.assign(entry, req.body);
    if (req.body.royaltyAmountMinor === undefined &&
        (req.body.grossAmountMinor !== undefined || req.body.royaltyRatePercent !== undefined)) {
        entry.royaltyAmountMinor = calculateRoyaltyMinor(entry.grossAmountMinor, entry.royaltyRatePercent);
    }
    entry.platformFeeMinor = Math.max(0, entry.grossAmountMinor - entry.royaltyAmountMinor);
    await entry.save();
    await recordAuditLog(req, {
        action: 'revenue.update',
        entityType: 'revenue',
        entityId: String(entry._id),
        summary: `Updated revenue entry ${entry.periodMonth}`,
        before,
        after: req.body,
    });
    return res.status(200).json({ success: true, message: 'Revenue entry updated.', data: entry });
});
export const deleteAdminRevenue = asyncHandler(async (req, res) => {
    const entry = await RevenueEntry.findByIdAndDelete(req.params.id);
    if (!entry)
        throw AppError.notFound('Revenue entry not found.');
    await recordAuditLog(req, {
        action: 'revenue.delete',
        entityType: 'revenue',
        entityId: String(req.params.id),
        summary: `Deleted revenue entry (${entry.periodMonth})`,
    });
    return res.status(200).json({ success: true, message: 'Revenue entry deleted.' });
});
//# sourceMappingURL=adminRevenue.controller.js.map