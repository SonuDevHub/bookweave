import { Enquiry } from '../../../models/Enquiry.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { escapeCsvCell, escapeRegex } from '../../../utils/security.js';
import { parsePaging } from '../admin.utils.js';
export const listAdminEnquiries = asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const status = String(req.query.status || '').trim();
    const filter = {};
    if (status && status !== 'all')
        filter.status = status;
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ authorName: rx }, { email: rx }, { bookTitle: rx }, { phone: rx }];
    }
    const [items, totalCount] = await Promise.all([
        Enquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Enquiry.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: items, totalCount, page, limit });
});
export const exportAdminEnquiriesCsv = asyncHandler(async (req, res) => {
    const status = String(req.query.status || '').trim();
    const filter = {};
    if (status && status !== 'all')
        filter.status = status;
    const rows = await Enquiry.find(filter).sort({ createdAt: -1 }).lean();
    const header = [
        'Author',
        'Email',
        'Phone',
        'City',
        'Book Title',
        'Genre',
        'Language',
        'Stage',
        'Est Pages',
        'Format',
        'ISBN',
        'Timeline',
        'Services',
        'Status',
        'Converted User',
        'Author Bio',
        'Website/Social',
        'Message',
        'Date',
    ];
    const csv = [
        header.map(escapeCsvCell).join(','),
        ...rows.map((r) => [
            r.authorName,
            r.email,
            r.phone,
            r.city || '',
            r.bookTitle,
            r.genre,
            r.language || 'en',
            r.manuscriptStatus,
            r.estimatedPages ?? '',
            r.publishingGoal || '',
            r.isbnStatus || '',
            r.targetLaunchTimeline || '',
            r.services,
            r.status,
            r.convertedUserId ? 'Yes' : 'No',
            r.authorBio || '',
            r.websiteOrSocial || '',
            r.message,
            new Date(r.createdAt).toISOString().slice(0, 10),
        ]
            .map(escapeCsvCell)
            .join(',')),
    ].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bookweave-enquiries.csv"');
    res.send('\uFEFF' + csv);
});
export const getAdminEnquiry = asyncHandler(async (req, res) => {
    const doc = await Enquiry.findById(req.params.id)
        .populate('convertedUserId', 'name email isAuthor')
        .populate('convertedAuthorId', 'name slug')
        .populate('convertedBookId', 'title slug publishingStatus')
        .lean();
    if (!doc)
        throw AppError.notFound('Enquiry not found.');
    return res.status(200).json({ success: true, data: doc });
});
export const updateAdminEnquiry = asyncHandler(async (req, res) => {
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!enquiry)
        throw AppError.notFound('Enquiry not found.');
    return res.status(200).json({ success: true, message: 'Enquiry updated.', data: enquiry });
});
export const deleteAdminEnquiry = asyncHandler(async (req, res) => {
    const deleted = await Enquiry.findByIdAndDelete(req.params.id);
    if (!deleted)
        throw AppError.notFound('Enquiry not found.');
    return res.status(200).json({ success: true, message: 'Enquiry deleted.' });
});
//# sourceMappingURL=adminEnquiries.controller.js.map