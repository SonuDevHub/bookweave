import mongoose from 'mongoose';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Book } from '../../models/Book.js';
import { Author } from '../../models/Author.js';
import { Enquiry } from '../../models/Enquiry.js';
import { User } from '../../models/User.js';
import { Order } from '../../models/Order.js';
import { Invoice } from '../../models/Invoice.js';
import { Review } from '../../models/Review.js';
import { RevenueEntry } from '../../models/RevenueEntry.js';
import { Payout } from '../../models/Payout.js';
import { AuditLog } from '../../models/AuditLog.js';
import { NewsletterSubscriber } from '../../models/NewsletterSubscriber.js';
import { ReadingList } from '../../models/ReadingList.js';
import { getOrCreateSiteSettings, SiteSettings } from '../../models/SiteSettings.js';
import { getNextSequence } from '../../models/Counter.js';
import { BOOK_PUBLISHING_STATUSES, CLOUDINARY_FOLDERS, CURRENCIES, ENQUIRY_STATUSES, PAYOUT_METHODS, PAYOUT_STATUSES, REVENUE_CHANNELS, REVENUE_STATUSES, REVIEW_STATUSES, } from '../../constants/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { generateUniqueSlug } from '../../utils/slugify.js';
import { escapeCsvCell, escapeRegex, isSafeHttpUrl } from '../../utils/security.js';
import { pickAvatarColor } from '../../utils/avatarColor.js';
import { calculateRoyaltyMinor } from '../../utils/money.js';
import { uploadImageBuffer, deleteCloudinaryAsset } from '../../config/cloudinary.js';
import { deleteStoredPdf } from '../../config/storage.js';
import { sendNotificationEmail } from '../../config/mailer.js';
import { getEnv } from '../../config/env.js';
import { requireAdmin, requirePermission } from '../../middleware/adminAuth.js';
import { bookMediaUpload, cleanupUploadedFiles, singleImageUpload } from '../../middleware/upload.js';
import { objectIdSchema, validate } from '../../middleware/validate.js';
import { recordAuditLog } from '../../middleware/auditLog.js';
import { mergeGenreOptions, parseGenresInput, parseJsonField, physicalLinkInputSchema, processCoverUploadFromPath, processPdfUpload, } from '../books/books.helpers.js';
import { recalculateBookRatings } from '../reviews/reviews.routes.js';
import { fulfillPaidOrder, renderInvoicePdfById } from '../orders/orders.service.js';
import { invalidateSeoCache } from '../seo/seo.service.js';
import rolesRoutes from './roles.routes.js';
import subadminsRoutes from './subadmins.routes.js';
const router = Router();
router.use(requireAdmin);
// Mount RBAC routes
router.use('/roles', rolesRoutes);
router.use('/subadmins', subadminsRoutes);
function parsePaging(query) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 10)));
    const search = String(query.search || query.q || '').trim();
    return { page, limit, skip: (page - 1) * limit, search };
}
// ── Dashboard Summary ─────────────────────────────────────────────
router.get('/dashboard/summary', requirePermission('dashboard', 'view'), asyncHandler(async (_req, res) => {
    const [totalBooks, publishedBooks, pendingSubmissions, totalAuthors, totalUsers, totalEnquiries, newEnquiries, totalOrders, newsletterCount, revenueTotals, monthlyRevenue, recentEnquiries, pendingBooks,] = await Promise.all([
        Book.countDocuments(),
        Book.countDocuments({ isPublished: true }),
        Book.countDocuments({ publishingStatus: { $in: ['submitted', 'under_review'] } }),
        Author.countDocuments({ isDeleted: { $ne: true } }),
        User.countDocuments(),
        Enquiry.countDocuments(),
        Enquiry.countDocuments({ status: 'new' }),
        Order.countDocuments(),
        NewsletterSubscriber.countDocuments({ isActive: true }),
        RevenueEntry.aggregate([
            {
                $group: {
                    _id: '$status',
                    grossMinor: { $sum: '$grossAmountMinor' },
                    royaltyMinor: { $sum: '$royaltyAmountMinor' },
                    units: { $sum: '$unitsSold' },
                },
            },
        ]),
        RevenueEntry.aggregate([
            {
                $group: {
                    _id: '$periodMonth',
                    grossMinor: { $sum: '$grossAmountMinor' },
                    royaltyMinor: { $sum: '$royaltyAmountMinor' },
                },
            },
            { $sort: { _id: -1 } },
            { $limit: 8 },
        ]),
        Enquiry.find().sort({ createdAt: -1 }).limit(6).lean(),
        Book.find({ publishingStatus: { $in: ['submitted', 'under_review'] } })
            .sort({ submittedAt: -1 })
            .limit(5)
            .select('title author genres publishingStatus submittedAt coverImage')
            .lean(),
    ]);
    let grossRevenueMinor = 0;
    let totalRoyaltyMinor = 0;
    let unpaidRoyaltyMinor = 0;
    let unitsSold = 0;
    for (const r of revenueTotals) {
        grossRevenueMinor += Number(r.grossMinor || 0);
        totalRoyaltyMinor += Number(r.royaltyMinor || 0);
        unitsSold += Number(r.units || 0);
        if (r._id !== 'paid')
            unpaidRoyaltyMinor += Number(r.royaltyMinor || 0);
    }
    return res.status(200).json({
        success: true,
        data: {
            counts: {
                totalBooks,
                publishedBooks,
                draftBooks: totalBooks - publishedBooks,
                pendingSubmissions,
                totalAuthors,
                totalUsers,
                totalEnquiries,
                newEnquiries,
                totalOrders,
                newsletterCount,
            },
            revenue: {
                currency: 'INR',
                grossRevenueMinor,
                totalRoyaltyMinor,
                unpaidRoyaltyMinor,
                unitsSold,
                monthly: [...monthlyRevenue].reverse(),
            },
            recentEnquiries,
            pendingBooks,
        },
    });
}));
// ── Books & Submissions ───────────────────────────────────────────
router.get('/books', requirePermission('books', 'view'), asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const status = String(req.query.status || '').trim();
    const genre = String(req.query.genre || '').trim();
    const filter = {};
    if (status && status !== 'all')
        filter.publishingStatus = status;
    if (genre && genre !== 'all')
        filter.genres = new RegExp(`^${escapeRegex(genre)}$`, 'i');
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ title: rx }, { author: rx }, { genres: rx }, { isbn: rx }];
    }
    const [items, totalCount] = await Promise.all([
        Book.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Book.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: items, totalCount, page, limit });
}));
router.get('/books/author-options', requirePermission('books', 'view'), asyncHandler(async (_req, res) => {
    const [authorUsers, authorDocs] = await Promise.all([
        User.find({ isAuthor: true })
            .select('name email authorProfileId profileImage avatarColor')
            .sort({ name: 1 })
            .lean(),
        Author.find({ isDeleted: { $ne: true } })
            .select('name slug userId profileImage designation')
            .sort({ name: 1 })
            .lean(),
    ]);
    const linkedAuthorIds = new Set(authorUsers.map((u) => (u.authorProfileId ? String(u.authorProfileId) : '')).filter(Boolean));
    const authorById = new Map(authorDocs.map((a) => [String(a._id), a]));
    const authorByUserId = new Map(authorDocs.filter((a) => a.userId).map((a) => [String(a.userId), a]));
    const options = [];
    for (const u of authorUsers) {
        const linked = (u.authorProfileId && authorById.get(String(u.authorProfileId))) ||
            authorByUserId.get(String(u._id)) ||
            null;
        if (linked)
            linkedAuthorIds.add(String(linked._id));
        options.push({
            value: `user:${String(u._id)}`,
            label: `${u.name} (${u.email})`,
            name: linked?.name || u.name,
            email: u.email,
            userId: String(u._id),
            authorProfileId: linked ? String(linked._id) : null,
            source: 'user',
        });
    }
    for (const a of authorDocs) {
        if (linkedAuthorIds.has(String(a._id)))
            continue;
        options.push({
            value: `author:${String(a._id)}`,
            label: `${a.name} (Author Profile)`,
            name: a.name,
            email: '',
            userId: a.userId ? String(a.userId) : null,
            authorProfileId: String(a._id),
            source: 'author',
        });
    }
    return res.status(200).json({ success: true, data: options });
}));
router.get('/books/genre-options', requirePermission('books', 'view'), asyncHandler(async (_req, res) => {
    const existing = await Book.distinct('genres');
    return res.status(200).json({ success: true, data: mergeGenreOptions(existing) });
}));
router.get('/books/:id', requirePermission('books', 'view'), asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id).lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    const [reviews, revenue] = await Promise.all([
        Review.find({ bookId: book._id }).populate('userId', 'name email profileImage avatarColor').sort({ createdAt: -1 }).limit(50).lean(),
        RevenueEntry.find({ bookId: book._id }).populate('authorId', 'name').sort({ periodMonth: -1 }).limit(50).lean(),
    ]);
    return res.status(200).json({ success: true, data: { ...book, reviews, revenueEntries: revenue } });
}));
router.post('/books', requirePermission('books', 'create'), ...bookMediaUpload(), asyncHandler(async (req, res) => {
    const files = req.files || {};
    const coverFile = files.coverImage?.[0];
    const pdfFile = files.ebookPdf?.[0];
    try {
        const title = String(req.body.title || '').trim();
        const authorNameInput = String(req.body.author || '').trim();
        const authorUserId = String(req.body.authorUserId || '').trim();
        const authorRefInput = String(req.body.authorRef || '').trim();
        const genres = parseGenresInput(req.body.genres, req.body.genre);
        const description = String(req.body.description || '').trim();
        if (!title || genres.length === 0 || !description || (!authorNameInput && !authorUserId && !authorRefInput)) {
            throw AppError.badRequest('Title, author, at least one genre, and description are required.');
        }
        if (!coverFile)
            throw AppError.badRequest('Please upload a book cover image.');
        const settings = await getOrCreateSiteSettings();
        const physicalRaw = parseJsonField(req.body.physicalLinks, []);
        const parsedLinks = z.array(physicalLinkInputSchema).max(8).safeParse(physicalRaw);
        if (!parsedLinks.success) {
            throw AppError.badRequest(parsedLinks.error.issues[0]?.message || 'Invalid physical links.');
        }
        let authorDoc = null;
        let submittedByUserId = null;
        if (authorUserId && /^[a-fA-F0-9]{24}$/.test(authorUserId)) {
            const userDoc = await User.findById(authorUserId);
            if (!userDoc)
                throw AppError.badRequest('Selected author user not found.');
            submittedByUserId = userDoc._id;
            if (userDoc.authorProfileId) {
                authorDoc = await Author.findOne({ _id: userDoc.authorProfileId, isDeleted: { $ne: true } });
            }
            if (!authorDoc) {
                authorDoc = await Author.findOne({ userId: userDoc._id, isDeleted: { $ne: true } });
            }
            if (!authorDoc) {
                const aSlug = await generateUniqueSlug(userDoc.name, async (c) => Boolean(await Author.exists({ slug: c })));
                authorDoc = await Author.create({
                    name: userDoc.name,
                    slug: aSlug,
                    userId: userDoc._id,
                    designation: 'Author',
                });
                userDoc.isAuthor = true;
                userDoc.authorProfileId = authorDoc._id;
                await userDoc.save();
            }
            else if (!userDoc.isAuthor || !userDoc.authorProfileId) {
                userDoc.isAuthor = true;
                userDoc.authorProfileId = authorDoc._id;
                await userDoc.save();
            }
        }
        else if (authorRefInput && /^[a-fA-F0-9]{24}$/.test(authorRefInput)) {
            authorDoc = await Author.findOne({ _id: authorRefInput, isDeleted: { $ne: true } });
            if (!authorDoc)
                throw AppError.badRequest('Selected author profile not found.');
            if (authorDoc.userId)
                submittedByUserId = authorDoc.userId;
        }
        else {
            authorDoc = await Author.findOne({
                name: { $regex: `^${escapeRegex(authorNameInput)}$`, $options: 'i' },
                isDeleted: { $ne: true },
            });
            if (!authorDoc) {
                const aSlug = await generateUniqueSlug(authorNameInput, async (c) => Boolean(await Author.exists({ slug: c })));
                authorDoc = await Author.create({ name: authorNameInput, slug: aSlug });
            }
            if (authorDoc.userId)
                submittedByUserId = authorDoc.userId;
        }
        const slug = await generateUniqueSlug(title, async (c) => Boolean(await Book.exists({ slug: c })));
        const isFree = req.body.isFree === 'true' || req.body.isFree === true;
        const priceMinor = isFree ? 0 : Math.max(0, Math.round(Number(req.body.priceINR || 0) * 100));
        const previewPages = Math.max(0, Math.min(30, Number(req.body.samplePages || 5)));
        const publishNow = req.body.publishingStatus === 'published' || req.body.isPublished === 'true';
        const coverImage = await processCoverUploadFromPath(coverFile.path);
        let pdfResult = null;
        try {
            if (pdfFile)
                pdfResult = await processPdfUpload(pdfFile, previewPages);
        }
        catch (err) {
            await deleteCloudinaryAsset(coverImage.publicId);
            throw err;
        }
        const book = await Book.create({
            title,
            subtitle: String(req.body.subtitle || '').trim(),
            slug,
            author: authorDoc.name,
            authorRef: authorDoc._id,
            submittedByUserId,
            genres,
            language: String(req.body.language || 'en').trim().toLowerCase(),
            description,
            isbn: String(req.body.isbn || '').trim(),
            pageCount: pdfResult?.pageCount || Number(req.body.pageCount || 0) || 0,
            publicationYear: Number(req.body.publicationYear) || new Date().getFullYear(),
            coverImage,
            ...(pdfResult
                ? {
                    ebookFile: { ...pdfResult.ebookFile, allowDownload: req.body.allowDownload === 'true' },
                    samplePdf: pdfResult.samplePdf,
                }
                : {}),
            physicalLinks: parsedLinks.data,
            isFree: isFree || priceMinor === 0,
            baseCurrency: 'INR',
            priceMinor,
            royaltyRatePercent: Number(req.body.royaltyRatePercent ?? settings.defaultRoyaltyPercent),
            publishingStatus: publishNow ? 'published' : String(req.body.publishingStatus || 'draft'),
            isPublished: publishNow,
            publishedAt: publishNow ? new Date() : null,
            metaTitle: String(req.body.metaTitle || '').trim(),
            metaDescription: String(req.body.metaDescription || '').trim(),
        });
        invalidateSeoCache();
        const enquiryId = String(req.body.enquiryId || '').trim();
        if (enquiryId && mongoose.isValidObjectId(enquiryId)) {
            await Enquiry.findByIdAndUpdate(enquiryId, {
                $set: { convertedBookId: book._id, convertedAt: new Date() },
            });
        }
        await recordAuditLog(req, {
            action: 'book.create',
            entityType: 'book',
            entityId: String(book._id),
            summary: `Created book "${book.title}"`,
        });
        return res.status(201).json({ success: true, message: 'Book created successfully.', data: book });
    }
    finally {
        await cleanupUploadedFiles(req);
    }
}));
router.patch('/books/:id', requirePermission('books', 'edit'), ...bookMediaUpload(), asyncHandler(async (req, res) => {
    const files = req.files || {};
    const coverFile = files.coverImage?.[0];
    const pdfFile = files.ebookPdf?.[0];
    try {
        const book = await Book.findById(req.params.id);
        if (!book)
            throw AppError.notFound('Book not found.');
        if (req.body.title)
            book.title = String(req.body.title).trim();
        if (req.body.subtitle !== undefined)
            book.subtitle = String(req.body.subtitle).trim();
        if (req.body.authorUserId && /^[a-fA-F0-9]{24}$/.test(String(req.body.authorUserId))) {
            const userDoc = await User.findById(req.body.authorUserId);
            if (!userDoc)
                throw AppError.badRequest('Selected author user not found.');
            book.submittedByUserId = userDoc._id;
            let authorDoc = userDoc.authorProfileId
                ? await Author.findOne({ _id: userDoc.authorProfileId, isDeleted: { $ne: true } })
                : null;
            if (!authorDoc)
                authorDoc = await Author.findOne({ userId: userDoc._id, isDeleted: { $ne: true } });
            if (!authorDoc) {
                const aSlug = await generateUniqueSlug(userDoc.name, async (c) => Boolean(await Author.exists({ slug: c })));
                authorDoc = await Author.create({
                    name: userDoc.name,
                    slug: aSlug,
                    userId: userDoc._id,
                    designation: 'Author',
                });
                userDoc.isAuthor = true;
                userDoc.authorProfileId = authorDoc._id;
                await userDoc.save();
            }
            book.authorRef = authorDoc._id;
            book.author = authorDoc.name;
        }
        else if (req.body.authorRef && /^[a-fA-F0-9]{24}$/.test(String(req.body.authorRef))) {
            const authorDoc = await Author.findOne({ _id: req.body.authorRef, isDeleted: { $ne: true } });
            if (!authorDoc)
                throw AppError.badRequest('Selected author profile not found.');
            book.authorRef = authorDoc._id;
            book.author = authorDoc.name;
            book.submittedByUserId = authorDoc.userId || null;
        }
        else if (req.body.author) {
            const aName = String(req.body.author).trim();
            book.author = aName;
            const authorDoc = await Author.findOne({
                name: { $regex: `^${escapeRegex(aName)}$`, $options: 'i' },
                isDeleted: { $ne: true },
            });
            if (authorDoc) {
                book.authorRef = authorDoc._id;
                if (authorDoc.userId)
                    book.submittedByUserId = authorDoc.userId;
            }
        }
        if (req.body.genres !== undefined || req.body.genre !== undefined) {
            const genres = parseGenresInput(req.body.genres, req.body.genre);
            if (genres.length === 0) {
                throw AppError.badRequest('Please select at least one genre.');
            }
            book.genres = genres;
        }
        if (req.body.language)
            book.language = String(req.body.language).trim().toLowerCase();
        if (req.body.description)
            book.description = String(req.body.description).trim();
        if (req.body.isbn !== undefined)
            book.isbn = String(req.body.isbn).trim();
        if (req.body.metaTitle !== undefined)
            book.metaTitle = String(req.body.metaTitle).trim();
        if (req.body.metaDescription !== undefined)
            book.metaDescription = String(req.body.metaDescription).trim();
        if (req.body.royaltyRatePercent !== undefined) {
            book.royaltyRatePercent = Math.min(100, Math.max(0, Number(req.body.royaltyRatePercent)));
        }
        if (req.body.publishingStatus && BOOK_PUBLISHING_STATUSES.includes(req.body.publishingStatus)) {
            book.publishingStatus = req.body.publishingStatus;
            book.isPublished = req.body.publishingStatus === 'published';
            if (book.isPublished && !book.publishedAt)
                book.publishedAt = new Date();
            if (!book.isPublished)
                book.publishedAt = null;
        }
        if (req.body.allowDownload !== undefined && book.ebookFile) {
            book.ebookFile.allowDownload = req.body.allowDownload === 'true' || req.body.allowDownload === true;
        }
        if (req.body.isFree !== undefined || req.body.priceINR !== undefined) {
            const isFree = req.body.isFree === 'true' || req.body.isFree === true;
            const priceMinor = isFree ? 0 : Math.max(0, Math.round(Number(req.body.priceINR || 0) * 100));
            book.isFree = isFree || priceMinor === 0;
            book.priceMinor = priceMinor;
        }
        if (req.body.physicalLinks !== undefined) {
            const physicalRaw = parseJsonField(req.body.physicalLinks, []);
            const parsedLinks = z.array(physicalLinkInputSchema).max(8).safeParse(physicalRaw);
            if (!parsedLinks.success) {
                throw AppError.badRequest(parsedLinks.error.issues[0]?.message || 'Invalid physical links.');
            }
            book.physicalLinks = parsedLinks.data;
        }
        if (coverFile) {
            const oldPublicId = book.coverImage?.publicId;
            book.coverImage = await processCoverUploadFromPath(coverFile.path);
            if (oldPublicId)
                await deleteCloudinaryAsset(oldPublicId);
        }
        if (pdfFile) {
            const previewPages = Math.max(0, Math.min(30, Number(req.body.samplePages || 5)));
            const pdfResult = await processPdfUpload(pdfFile, previewPages, book.ebookFile, book.samplePdf);
            book.ebookFile = {
                ...pdfResult.ebookFile,
                allowDownload: req.body.allowDownload === 'true' || book.ebookFile?.allowDownload || false,
            };
            book.samplePdf = pdfResult.samplePdf;
            book.pageCount = pdfResult.pageCount;
        }
        await book.save();
        invalidateSeoCache();
        await recordAuditLog(req, {
            action: 'book.update',
            entityType: 'book',
            entityId: String(book._id),
            summary: `Updated book "${book.title}"`,
        });
        return res.status(200).json({ success: true, message: 'Book updated successfully.', data: book });
    }
    finally {
        await cleanupUploadedFiles(req);
    }
}));
router.patch('/books/:id/status', requirePermission('books', 'approve'), validate(z.object({
    publishingStatus: z.enum(BOOK_PUBLISHING_STATUSES),
    reviewNotes: z.string().trim().max(2000).optional().default(''),
})), asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book)
        throw AppError.notFound('Book not found.');
    const beforeStatus = book.publishingStatus;
    book.publishingStatus = req.body.publishingStatus;
    book.reviewNotes = req.body.reviewNotes;
    book.reviewedByAdminId = req.admin.id;
    book.reviewedAt = new Date();
    const nowPublished = req.body.publishingStatus === 'published';
    book.isPublished = nowPublished;
    if (nowPublished && !book.publishedAt)
        book.publishedAt = new Date();
    if (!nowPublished)
        book.publishedAt = null;
    await book.save();
    invalidateSeoCache();
    if (book.submittedByUserId) {
        const owner = await User.findById(book.submittedByUserId).select('email name').lean();
        if (owner?.email) {
            sendNotificationEmail({
                to: owner.email,
                subject: `Update on Your Book "${book.title}" — BookWeave`,
                greeting: `Dear ${owner.name},`,
                heading: `Your book status is now: ${book.publishingStatus.replace(/_/g, ' ').toUpperCase()}`,
                bodyParagraph: book.reviewNotes ||
                    (nowPublished
                        ? 'Congratulations! Your book is now live on BookWeave.'
                        : 'Open Author Studio for details.'),
                highlightLabel: 'Book Title',
                highlightValue: book.title,
                ctaLabel: nowPublished ? 'View Live Book' : 'Open Author Studio',
                ctaUrl: nowPublished
                    ? `${getEnv().normalizedSiteUrl}/books/${book.slug}`
                    : `${getEnv().normalizedSiteUrl}/author`,
            }).catch(() => { });
        }
    }
    await recordAuditLog(req, {
        action: 'book.status_change',
        entityType: 'book',
        entityId: String(book._id),
        summary: `Changed "${book.title}" status: ${beforeStatus} → ${book.publishingStatus}`,
        before: { status: beforeStatus },
        after: { status: book.publishingStatus, reviewNotes: book.reviewNotes },
    });
    return res.status(200).json({ success: true, message: 'Book status updated.', data: book });
}));
router.delete('/books/:id', requirePermission('books', 'delete'), asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id);
    if (!book)
        throw AppError.notFound('Book not found.');
    await Promise.allSettled([
        deleteCloudinaryAsset(book.coverImage?.publicId),
        deleteStoredPdf(book.ebookFile, 'ebooks'),
        deleteStoredPdf(book.samplePdf, 'samples'),
    ]);
    await book.deleteOne();
    invalidateSeoCache();
    await recordAuditLog(req, {
        action: 'book.delete',
        entityType: 'book',
        entityId: String(req.params.id),
        summary: `Deleted book "${book.title}"`,
    });
    return res.status(200).json({ success: true, message: 'Book deleted.' });
}));
// ── Authors ───────────────────────────────────────────────────────
router.get('/authors', requirePermission('authors', 'view'), asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = { isDeleted: { $ne: true } };
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ name: rx }, { designation: rx }, { bio: rx }];
    }
    if (req.query.isFeatured === 'true' || req.query.isFeatured === 'false') {
        filter.isFeatured = req.query.isFeatured === 'true';
    }
    const [authors, totalCount, counts] = await Promise.all([
        Author.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Author.countDocuments(filter),
        Book.aggregate([{ $group: { _id: { $toLower: '$author' }, count: { $sum: 1 } } }]),
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), Number(c.count)]));
    return res.status(200).json({
        success: true,
        data: authors.map((a) => ({ ...a, bookCount: countMap.get(a.name.toLowerCase()) || 0 })),
        totalCount,
        page,
        limit,
    });
}));
router.get('/authors/:id', requirePermission('authors', 'view'), asyncHandler(async (req, res) => {
    const author = await Author.findOne({ _id: req.params.id, isDeleted: { $ne: true } }).lean();
    if (!author)
        throw AppError.notFound('Author not found.');
    const [books, payouts] = await Promise.all([
        Book.find({ $or: [{ authorRef: author._id }, { author: author.name }] }).sort({ createdAt: -1 }).lean(),
        Payout.find({ authorId: author._id }).sort({ createdAt: -1 }).lean(),
    ]);
    return res.status(200).json({ success: true, data: { ...author, books, payouts } });
}));
router.post('/authors', requirePermission('authors', 'create'), ...singleImageUpload('profileImage'), asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    if (!name)
        throw AppError.badRequest('Author name is required.');
    const dup = await Author.exists({ name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' }, isDeleted: { $ne: true } });
    if (dup)
        throw AppError.conflict('An author with this name already exists.');
    const profileImage = req.file
        ? await uploadImageBuffer(req.file.buffer, CLOUDINARY_FOLDERS.AUTHORS)
        : { url: '', publicId: '' };
    const slug = await generateUniqueSlug(name, async (c) => Boolean(await Author.exists({ slug: c })));
    const author = await Author.create({
        name,
        slug,
        designation: String(req.body.designation || '').trim(),
        bio: String(req.body.bio || '').trim(),
        websiteUrl: isSafeHttpUrl(String(req.body.websiteUrl || '')) ? String(req.body.websiteUrl) : '',
        isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
        profileImage,
    });
    invalidateSeoCache();
    return res.status(201).json({ success: true, message: 'Author created.', data: author });
}));
router.patch('/authors/:id', requirePermission('authors', 'edit'), ...singleImageUpload('profileImage'), asyncHandler(async (req, res) => {
    const author = await Author.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
    if (!author)
        throw AppError.notFound('Author not found.');
    const oldName = author.name;
    if (req.body.name)
        author.name = String(req.body.name).trim();
    if (req.body.designation !== undefined)
        author.designation = String(req.body.designation).trim();
    if (req.body.bio !== undefined)
        author.bio = String(req.body.bio).trim();
    if (req.body.isFeatured !== undefined)
        author.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    if (req.body.websiteUrl !== undefined) {
        const w = String(req.body.websiteUrl).trim();
        author.websiteUrl = !w ? '' : isSafeHttpUrl(w) ? w : author.websiteUrl;
    }
    if (req.file) {
        const oldPublicId = author.profileImage?.publicId;
        author.profileImage = await uploadImageBuffer(req.file.buffer, CLOUDINARY_FOLDERS.AUTHORS);
        if (oldPublicId)
            await deleteCloudinaryAsset(oldPublicId);
    }
    await author.save();
    if (oldName !== author.name)
        await Book.updateMany({ authorRef: author._id }, { $set: { author: author.name } });
    invalidateSeoCache();
    return res.status(200).json({ success: true, message: 'Author updated.', data: author });
}));
router.delete('/authors/:id', requirePermission('authors', 'delete'), asyncHandler(async (req, res) => {
    const author = await Author.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
    if (!author)
        throw AppError.notFound('Author not found.');
    const oldPublicId = author.profileImage?.publicId;
    author.isDeleted = true;
    await author.save();
    if (oldPublicId)
        await deleteCloudinaryAsset(oldPublicId);
    invalidateSeoCache();
    return res.status(200).json({ success: true, message: 'Author removed.' });
}));
// ── Enquiries ─────────────────────────────────────────────────────
router.get('/enquiries', requirePermission('enquiries', 'view'), asyncHandler(async (req, res) => {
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
}));
router.get('/enquiries/export', requirePermission('enquiries', 'export'), asyncHandler(async (req, res) => {
    const status = String(req.query.status || '').trim();
    const filter = {};
    if (status && status !== 'all')
        filter.status = status;
    const rows = await Enquiry.find(filter).sort({ createdAt: -1 }).lean();
    const header = ['Author', 'Email', 'Phone', 'City', 'Book Title', 'Genre', 'Language', 'Stage', 'Est Pages', 'Format', 'ISBN', 'Timeline', 'Services', 'Status', 'Converted User', 'Author Bio', 'Website/Social', 'Message', 'Date'];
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
}));
router.get('/enquiries/:id', requirePermission('enquiries', 'view'), asyncHandler(async (req, res) => {
    const doc = await Enquiry.findById(req.params.id)
        .populate('convertedUserId', 'name email isAuthor')
        .populate('convertedAuthorId', 'name slug')
        .populate('convertedBookId', 'title slug publishingStatus')
        .lean();
    if (!doc)
        throw AppError.notFound('Enquiry not found.');
    return res.status(200).json({ success: true, data: doc });
}));
router.patch('/enquiries/:id', requirePermission('enquiries', 'edit'), validate(z.object({ status: z.enum(ENQUIRY_STATUSES).optional(), adminNotes: z.string().trim().max(3000).optional() })), asyncHandler(async (req, res) => {
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!enquiry)
        throw AppError.notFound('Enquiry not found.');
    return res.status(200).json({ success: true, message: 'Enquiry updated.', data: enquiry });
}));
router.delete('/enquiries/:id', requirePermission('enquiries', 'delete'), asyncHandler(async (req, res) => {
    const deleted = await Enquiry.findByIdAndDelete(req.params.id);
    if (!deleted)
        throw AppError.notFound('Enquiry not found.');
    return res.status(200).json({ success: true, message: 'Enquiry deleted.' });
}));
// ── Revenue Ledger ────────────────────────────────────────────────
const revenueInputSchema = z.object({
    authorId: objectIdSchema,
    bookId: objectIdSchema,
    periodMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Period must be YYYY-MM'),
    channel: z.enum(REVENUE_CHANNELS).default('bookweave_pdf'),
    unitsSold: z.coerce.number().int().min(0),
    currency: z.enum(CURRENCIES).default('INR'),
    grossAmountMinor: z.coerce.number().int().min(0),
    royaltyRatePercent: z.coerce.number().min(0).max(100),
    royaltyAmountMinor: z.coerce.number().int().min(0).optional(),
    status: z.enum(REVENUE_STATUSES).default('accrued'),
    notes: z.string().trim().max(1000).optional().default(''),
});
router.get('/revenue', requirePermission('revenue', 'view'), asyncHandler(async (req, res) => {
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
}));
router.get('/revenue/export', requirePermission('revenue', 'export'), asyncHandler(async (_req, res) => {
    const rows = await RevenueEntry.find()
        .sort({ periodMonth: -1 })
        .populate('authorId', 'name')
        .populate('bookId', 'title')
        .lean();
    const header = ['Month', 'Author', 'Book', 'Channel', 'Source', 'Units', 'Currency', 'Gross', 'Royalty %', 'Royalty Amount', 'Status', 'Notes'];
    const csv = [
        header.map(escapeCsvCell).join(','),
        ...rows.map((r) => [r.periodMonth, r.authorId?.name || '', r.bookId?.title || '', r.channel, r.source, r.unitsSold, r.currency, (r.grossAmountMinor / 100).toFixed(2), r.royaltyRatePercent, (r.royaltyAmountMinor / 100).toFixed(2), r.status, r.notes]
            .map(escapeCsvCell)
            .join(',')),
    ].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bookweave-revenue.csv"');
    res.send('\uFEFF' + csv);
}));
router.get('/revenue/:id', requirePermission('revenue', 'view'), asyncHandler(async (req, res) => {
    const entry = await RevenueEntry.findById(req.params.id)
        .populate('authorId', 'name slug')
        .populate('bookId', 'title slug')
        .populate('payoutId', 'payoutNumber status')
        .lean();
    if (!entry)
        throw AppError.notFound('Revenue entry not found.');
    return res.status(200).json({ success: true, data: entry });
}));
router.post('/revenue', requirePermission('revenue', 'create'), validate(revenueInputSchema), asyncHandler(async (req, res) => {
    const data = req.body;
    const royaltyMinor = typeof data.royaltyAmountMinor === 'number'
        ? data.royaltyAmountMinor
        : calculateRoyaltyMinor(data.grossAmountMinor, data.royaltyRatePercent);
    const entry = await RevenueEntry.create({
        ...data,
        royaltyAmountMinor: royaltyMinor,
        platformFeeMinor: Math.max(0, data.grossAmountMinor - royaltyMinor),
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
}));
router.patch('/revenue/:id', requirePermission('revenue', 'edit'), validate(revenueInputSchema.partial()), asyncHandler(async (req, res) => {
    const entry = await RevenueEntry.findById(req.params.id);
    if (!entry)
        throw AppError.notFound('Revenue entry not found.');
    const before = entry.toObject();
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
}));
router.delete('/revenue/:id', requirePermission('revenue', 'delete'), asyncHandler(async (req, res) => {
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
}));
// ── Payouts ───────────────────────────────────────────────────────
router.get('/payouts', requirePermission('payouts', 'view'), asyncHandler(async (req, res) => {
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
}));
router.post('/payouts', requirePermission('payouts', 'create'), validate(z.object({
    authorId: objectIdSchema,
    periodLabel: z.string().trim().min(2).max(80),
    currency: z.enum(CURRENCIES).default('INR'),
    amountMinor: z.coerce.number().int().min(1),
    method: z.enum(PAYOUT_METHODS).default('bank_transfer'),
    reference: z.string().trim().max(140).optional().default(''),
    status: z.enum(PAYOUT_STATUSES).default('pending'),
    notes: z.string().trim().max(1000).optional().default(''),
    revenueEntryIds: z.array(objectIdSchema).optional().default([]),
})), asyncHandler(async (req, res) => {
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
}));
router.patch('/payouts/:id', requirePermission('payouts', 'approve'), validate(z.object({ status: z.enum(PAYOUT_STATUSES), reference: z.string().trim().max(140).optional(), notes: z.string().trim().max(1000).optional() })), asyncHandler(async (req, res) => {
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
}));
// ── Orders & Invoices ─────────────────────────────────────────────
router.get('/orders', requirePermission('orders', 'view'), asyncHandler(async (req, res) => {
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
}));
router.get('/orders/:id', requirePermission('orders', 'view'), asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).lean();
    if (!order)
        throw AppError.notFound('Order not found.');
    const invoice = await Invoice.findOne({ orderId: order._id }).lean();
    return res.status(200).json({ success: true, data: { ...order, invoice } });
}));
router.patch('/orders/:id/mark-paid', requirePermission('orders', 'approve'), validate(z.object({ paymentReference: z.string().trim().max(120).optional().default('MANUAL-CONFIRMED') })), asyncHandler(async (req, res) => {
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
        data: { order: paidOrder, invoiceId: String(invoice._id), invoiceNumber: invoice.invoiceNumber },
    });
}));
router.get('/invoices/:id/pdf', requirePermission('orders', 'export'), asyncHandler(async (req, res) => {
    const { buffer, filename } = await renderInvoicePdfById(String(req.params.id));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.end(buffer);
}));
// ── Reviews ───────────────────────────────────────────────────────
router.get('/reviews', requirePermission('reviews', 'view'), asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const status = String(req.query.status || '').trim();
    const filter = {};
    if (status && status !== 'all')
        filter.status = status;
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        const [matchedBooks, matchedUsers] = await Promise.all([
            Book.find({ title: rx }).select('_id').lean(),
            User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id').lean(),
        ]);
        filter.$or = [
            { title: rx },
            { body: rx },
            ...(matchedBooks.length ? [{ bookId: { $in: matchedBooks.map((b) => b._id) } }] : []),
            ...(matchedUsers.length ? [{ userId: { $in: matchedUsers.map((u) => u._id) } }] : []),
        ];
    }
    const [reviews, totalCount] = await Promise.all([
        Review.find(filter)
            .sort({ reportCount: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('bookId', 'title slug')
            .populate('userId', 'name email profileImage avatarColor')
            .lean(),
        Review.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: reviews, totalCount, page, limit });
}));
router.get('/reviews/:id', requirePermission('reviews', 'view'), asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id)
        .populate('bookId', 'title slug author genres coverImage')
        .populate('userId', 'name email profileImage avatarColor isAuthor')
        .lean();
    if (!review)
        throw AppError.notFound('Review not found.');
    return res.status(200).json({ success: true, data: review });
}));
router.patch('/reviews/:id/moderate', requirePermission('reviews', 'approve'), validate(z.object({ status: z.enum(REVIEW_STATUSES), moderationNote: z.string().trim().max(500).optional().default('') })), asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!review)
        throw AppError.notFound('Review not found.');
    await recalculateBookRatings(review.bookId);
    return res.status(200).json({ success: true, message: 'Review updated.', data: review });
}));
router.delete('/reviews/:id', requirePermission('reviews', 'delete'), asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review)
        throw AppError.notFound('Review not found.');
    await recalculateBookRatings(review.bookId);
    return res.status(200).json({ success: true, message: 'Review deleted.' });
}));
// ── Users ─────────────────────────────────────────────────────────
router.get('/users', requirePermission('users', 'view'), asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = {};
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }
    if (req.query.isAuthor === 'true' || req.query.isAuthor === 'false') {
        filter.isAuthor = req.query.isAuthor === 'true';
    }
    if (req.query.isBlocked === 'true' || req.query.isBlocked === 'false') {
        filter.isBlocked = req.query.isBlocked === 'true';
    }
    const [users, totalCount] = await Promise.all([
        User.find(filter)
            .select('name email phone profileImage avatarColor isAuthor emailVerified isBlocked preferredLocale preferredCurrency lastLoginAt createdAt')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        User.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: users, totalCount, page, limit });
}));
router.get('/users/:id', requirePermission('users', 'view'), asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).select('-passwordHash').lean();
    if (!user)
        throw AppError.notFound('User not found.');
    const [library, orders, reviews, authorProfile] = await Promise.all([
        ReadingList.find({ userId: user._id }).populate('bookId', 'title slug coverImage').lean(),
        Order.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
        Review.find({ userId: user._id }).populate('bookId', 'title slug').sort({ createdAt: -1 }).lean(),
        user.authorProfileId
            ? Author.findById(user.authorProfileId).select('name slug designation bio websiteUrl').lean()
            : Promise.resolve(null),
    ]);
    return res.status(200).json({ success: true, data: { ...user, authorProfile, library, orders, reviews } });
}));
router.post('/users', requirePermission('users', 'create'), ...singleImageUpload('profileImage'), asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim();
    const isAuthor = req.body.isAuthor === 'true' || req.body.isAuthor === true;
    const emailVerified = req.body.emailVerified === 'true' || req.body.emailVerified === true;
    const isBlocked = req.body.isBlocked === 'true' || req.body.isBlocked === true;
    const preferredLocale = ['en', 'hi'].includes(String(req.body.preferredLocale)) ? String(req.body.preferredLocale) : 'en';
    const preferredCurrency = CURRENCIES.includes(String(req.body.preferredCurrency)) ? String(req.body.preferredCurrency) : 'INR';
    const designation = String(req.body.designation || '').trim();
    const bio = String(req.body.bio || '').trim();
    if (name.length < 2)
        throw AppError.badRequest('Name must be at least 2 characters.');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw AppError.badRequest('Valid email is required.');
    if (password.length < 8)
        throw AppError.badRequest('Password must be at least 8 characters.');
    const exists = await User.exists({ email });
    if (exists)
        throw AppError.conflict('A user with this email already exists.');
    const profileImage = req.file
        ? await uploadImageBuffer(req.file.buffer, 'bookweave/avatars')
        : { url: '', publicId: '' };
    const user = await User.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, 12),
        phone,
        profileImage,
        avatarColor: pickAvatarColor(email),
        isAuthor,
        emailVerified,
        isBlocked,
        preferredLocale,
        preferredCurrency,
    });
    if (isAuthor) {
        const aSlug = await generateUniqueSlug(name, async (c) => Boolean(await Author.exists({ slug: c })));
        const authorDoc = await Author.create({
            name,
            slug: aSlug,
            designation: designation || 'Author',
            bio,
            userId: user._id,
            profileImage,
        });
        user.authorProfileId = authorDoc._id;
        await user.save();
    }
    const enquiryId = String(req.body.enquiryId || '').trim();
    if (enquiryId && mongoose.isValidObjectId(enquiryId)) {
        const enq = await Enquiry.findById(enquiryId);
        if (enq) {
            enq.convertedUserId = user._id;
            if (user.authorProfileId)
                enq.convertedAuthorId = user.authorProfileId;
            if (!enq.convertedAt)
                enq.convertedAt = new Date();
            if (enq.status === 'new')
                enq.status = 'contacted';
            await enq.save();
        }
    }
    await recordAuditLog(req, {
        action: 'user.create',
        entityType: 'user',
        entityId: String(user._id),
        summary: `Created user "${user.email}"${isAuthor ? ' (Author)' : ''}`,
    });
    const safeUser = await User.findById(user._id).select('-passwordHash').lean();
    return res.status(201).json({ success: true, message: 'User created successfully.', data: safeUser });
}));
router.patch('/users/:id', requirePermission('users', 'edit'), ...singleImageUpload('profileImage'), asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user)
        throw AppError.notFound('User not found.');
    const oldName = user.name;
    if (req.body.name !== undefined) {
        const name = String(req.body.name).trim();
        if (name.length < 2)
            throw AppError.badRequest('Name must be at least 2 characters.');
        user.name = name;
    }
    if (req.body.phone !== undefined)
        user.phone = String(req.body.phone).trim();
    if (req.body.preferredLocale && ['en', 'hi'].includes(String(req.body.preferredLocale))) {
        user.preferredLocale = String(req.body.preferredLocale);
    }
    if (req.body.preferredCurrency && CURRENCIES.includes(String(req.body.preferredCurrency))) {
        user.preferredCurrency = String(req.body.preferredCurrency);
    }
    if (req.body.emailVerified !== undefined) {
        user.emailVerified = req.body.emailVerified === 'true' || req.body.emailVerified === true;
    }
    if (req.body.isBlocked !== undefined) {
        const nextBlocked = req.body.isBlocked === 'true' || req.body.isBlocked === true;
        if (nextBlocked !== user.isBlocked) {
            user.isBlocked = nextBlocked;
            if (nextBlocked)
                user.tokenVersion = (user.tokenVersion ?? 0) + 1;
        }
    }
    if (req.body.password !== undefined && String(req.body.password).length > 0) {
        const pwd = String(req.body.password);
        if (pwd.length < 8)
            throw AppError.badRequest('New password must be at least 8 characters.');
        user.passwordHash = await bcrypt.hash(pwd, 12);
        user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    }
    if (req.file) {
        const oldPublicId = user.profileImage?.publicId;
        user.profileImage = await uploadImageBuffer(req.file.buffer, 'bookweave/avatars');
        if (oldPublicId)
            await deleteCloudinaryAsset(oldPublicId);
    }
    if (req.body.isAuthor !== undefined) {
        user.isAuthor = req.body.isAuthor === 'true' || req.body.isAuthor === true;
    }
    const designation = req.body.designation !== undefined ? String(req.body.designation).trim() : undefined;
    const bio = req.body.bio !== undefined ? String(req.body.bio).trim() : undefined;
    if (user.isAuthor) {
        let authorDoc = user.authorProfileId
            ? await Author.findOne({ _id: user.authorProfileId, isDeleted: { $ne: true } })
            : null;
        if (!authorDoc)
            authorDoc = await Author.findOne({ userId: user._id, isDeleted: { $ne: true } });
        if (!authorDoc) {
            const aSlug = await generateUniqueSlug(user.name, async (c) => Boolean(await Author.exists({ slug: c })));
            authorDoc = await Author.create({
                name: user.name,
                slug: aSlug,
                designation: designation || 'Author',
                bio: bio || '',
                userId: user._id,
                profileImage: user.profileImage,
            });
        }
        else {
            if (user.name !== oldName && authorDoc.name === oldName) {
                authorDoc.name = user.name;
                await Book.updateMany({ authorRef: authorDoc._id }, { $set: { author: user.name } });
            }
            if (designation !== undefined)
                authorDoc.designation = designation;
            if (bio !== undefined)
                authorDoc.bio = bio;
            if (req.file)
                authorDoc.profileImage = user.profileImage;
            await authorDoc.save();
        }
        user.authorProfileId = authorDoc._id;
    }
    await user.save();
    invalidateSeoCache();
    await recordAuditLog(req, {
        action: 'user.update',
        entityType: 'user',
        entityId: String(user._id),
        summary: `Updated user "${user.email}"`,
    });
    const safeUser = await User.findById(user._id).select('-passwordHash').lean();
    return res.status(200).json({ success: true, message: 'User updated successfully.', data: safeUser });
}));
router.patch('/users/:id/status', requirePermission('users', 'edit'), validate(z.object({ isBlocked: z.boolean() })), asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { isBlocked: req.body.isBlocked }, $inc: { tokenVersion: 1 } }, { new: true }).select('name email isBlocked');
    if (!user)
        throw AppError.notFound('User not found.');
    return res.status(200).json({ success: true, message: 'User status updated.', data: user });
}));
// ── Newsletter ────────────────────────────────────────────────────
router.get('/newsletter', requirePermission('newsletter', 'view'), asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = {};
    if (search)
        filter.email = new RegExp(escapeRegex(search), 'i');
    const [items, totalCount] = await Promise.all([
        NewsletterSubscriber.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        NewsletterSubscriber.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: items, totalCount, page, limit });
}));
router.get('/newsletter/export', requirePermission('newsletter', 'export'), asyncHandler(async (_req, res) => {
    const rows = await NewsletterSubscriber.find({ isActive: true }).sort({ createdAt: -1 }).lean();
    const csv = [
        ['Email', 'Locale', 'Source', 'Subscribed Date'].map(escapeCsvCell).join(','),
        ...rows.map((r) => [r.email, r.locale, r.source, new Date(r.createdAt).toISOString().slice(0, 10)].map(escapeCsvCell).join(',')),
    ].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bookweave-newsletter.csv"');
    res.send('\uFEFF' + csv);
}));
router.delete('/newsletter/:id', requirePermission('newsletter', 'delete'), asyncHandler(async (req, res) => {
    await NewsletterSubscriber.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Subscriber removed.' });
}));
// ── Settings ──────────────────────────────────────────────────────
router.get('/settings', requirePermission('settings', 'view'), asyncHandler(async (_req, res) => {
    const settings = await getOrCreateSiteSettings();
    return res.status(200).json({ success: true, data: settings });
}));
router.patch('/settings', requirePermission('settings', 'edit'), validate(z.object({
    paymentMode: z.enum(['disabled', 'razorpay', 'stripe']).optional(),
    defaultRoyaltyPercent: z.coerce.number().min(0).max(100).optional(),
    taxEnabled: z.boolean().optional(),
    taxLabel: z.string().trim().max(20).optional(),
    taxRatePercent: z.coerce.number().min(0).max(50).optional(),
    sellerLegalName: z.string().trim().max(150).optional(),
    sellerEmail: z.string().trim().email().optional(),
    sellerAddress: z.string().trim().max(400).optional(),
    sellerGstin: z.string().trim().max(40).optional(),
    exchangeRates: z.object({ USD: z.coerce.number().positive(), EUR: z.coerce.number().positive(), GBP: z.coerce.number().positive() }).optional(),
    allowNewAuthorSubmissions: z.boolean().optional(),
    autoApproveReviews: z.boolean().optional(),
    seoDefaults: z.object({ siteTitle: z.string().trim().max(160), siteDescription: z.string().trim().max(320), defaultOgImage: z.string().trim().max(500).optional().default('') }).optional(),
})), asyncHandler(async (req, res) => {
    const current = await getOrCreateSiteSettings();
    const update = { ...req.body };
    if (req.body.exchangeRates)
        update.ratesUpdatedAt = new Date();
    const updated = await SiteSettings.findByIdAndUpdate(current._id, { $set: update }, { new: true, runValidators: true });
    invalidateSeoCache();
    await recordAuditLog(req, { action: 'settings.update', entityType: 'settings', entityId: String(current._id), summary: 'Updated global site settings', after: req.body });
    return res.status(200).json({ success: true, message: 'Settings saved.', data: updated });
}));
// ── Audit Logs ────────────────────────────────────────────────────
router.get('/audit-logs', requirePermission('audit_logs', 'view'), asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = {};
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ adminEmail: rx }, { action: rx }, { summary: rx }];
    }
    const [logs, totalCount] = await Promise.all([
        AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        AuditLog.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: logs, totalCount, page, limit });
}));
export default router;
//# sourceMappingURL=admin.routes.js.map