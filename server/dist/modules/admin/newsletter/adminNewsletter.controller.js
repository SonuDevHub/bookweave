import { NewsletterSubscriber } from '../../../models/NewsletterSubscriber.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { escapeCsvCell, escapeRegex } from '../../../utils/security.js';
import { parsePaging } from '../admin.utils.js';
export const listAdminNewsletter = asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = {};
    if (search)
        filter.email = new RegExp(escapeRegex(search), 'i');
    const [items, totalCount] = await Promise.all([
        NewsletterSubscriber.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        NewsletterSubscriber.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: items, totalCount, page, limit });
});
export const exportAdminNewsletterCsv = asyncHandler(async (_req, res) => {
    const rows = await NewsletterSubscriber.find({ isActive: true }).sort({ createdAt: -1 }).lean();
    const csv = [
        ['Email', 'Locale', 'Source', 'Subscribed Date'].map(escapeCsvCell).join(','),
        ...rows.map((r) => [r.email, r.locale, r.source, new Date(r.createdAt).toISOString().slice(0, 10)]
            .map(escapeCsvCell)
            .join(',')),
    ].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bookweave-newsletter.csv"');
    res.send('\uFEFF' + csv);
});
export const deleteAdminNewsletter = asyncHandler(async (req, res) => {
    await NewsletterSubscriber.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Subscriber removed.' });
});
//# sourceMappingURL=adminNewsletter.controller.js.map