import mongoose from 'mongoose';
import { z } from 'zod';
import { Book } from '../../../models/Book.js';
import { Author } from '../../../models/Author.js';
import { User } from '../../../models/User.js';
import { Review } from '../../../models/Review.js';
import { RevenueEntry } from '../../../models/RevenueEntry.js';
import { Enquiry } from '../../../models/Enquiry.js';
import { getOrCreateSiteSettings } from '../../../models/SiteSettings.js';
import { BOOK_PUBLISHING_STATUSES } from '../../../constants/index.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { generateUniqueSlug } from '../../../utils/slugify.js';
import { escapeRegex } from '../../../utils/security.js';
import { deleteCloudinaryAsset } from '../../../config/cloudinary.js';
import { deleteStoredPdf } from '../../../config/storage.js';
import { sendNotificationEmail } from '../../../config/mailer.js';
import { getEnv } from '../../../config/env.js';
import { cleanupUploadedFiles } from '../../../middleware/upload.js';
import { recordAuditLog } from '../../../middleware/auditLog.js';
import { mergeGenreOptions, parseBoundedNumber, parseGenresInput, parseJsonField, physicalLinkInputSchema, processCoverUploadFromPath, processPdfUpload, } from '../../books/books.service.js';
import { invalidateSeoCache } from '../../seo/seo.service.js';
import { parsePaging } from '../admin.utils.js';
export const listAdminBooks = asyncHandler(async (req, res) => {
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
});
export const getAuthorOptions = asyncHandler(async (_req, res) => {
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
});
export const getGenreOptions = asyncHandler(async (_req, res) => {
    const existing = await Book.distinct('genres');
    return res.status(200).json({ success: true, data: mergeGenreOptions(existing) });
});
export const getAdminBook = asyncHandler(async (req, res) => {
    const book = await Book.findById(req.params.id).lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    const [reviews, revenue] = await Promise.all([
        Review.find({ bookId: book._id })
            .populate('userId', 'name email profileImage avatarColor')
            .sort({ createdAt: -1 })
            .limit(50)
            .lean(),
        RevenueEntry.find({ bookId: book._id })
            .populate('authorId', 'name')
            .sort({ periodMonth: -1 })
            .limit(50)
            .lean(),
    ]);
    return res.status(200).json({ success: true, data: { ...book, reviews, revenueEntries: revenue } });
});
export const createAdminBook = asyncHandler(async (req, res) => {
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
        const priceMinor = isFree
            ? 0
            : Math.round(parseBoundedNumber(req.body.priceINR, 0, 0, 500000) * 100);
        const previewPages = Math.round(parseBoundedNumber(req.body.samplePages, 5, 0, 30));
        const royaltyRatePercent = parseBoundedNumber(req.body.royaltyRatePercent, settings.defaultRoyaltyPercent, 0, 100);
        const publishNow = req.body.publishingStatus === 'published' || req.body.isPublished === 'true';
        const publishingStatus = publishNow
            ? 'published'
            : BOOK_PUBLISHING_STATUSES.includes(req.body.publishingStatus)
                ? req.body.publishingStatus
                : 'draft';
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
            pageCount: pdfResult?.pageCount || Math.round(parseBoundedNumber(req.body.pageCount, 0, 0)),
            publicationYear: Math.round(parseBoundedNumber(req.body.publicationYear, new Date().getFullYear(), 1900, 2100)),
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
            royaltyRatePercent,
            publishingStatus,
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
});
export const updateAdminBook = asyncHandler(async (req, res) => {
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
            if (genres.length === 0)
                throw AppError.badRequest('Please select at least one genre.');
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
        if (req.body.metaDescription !== undefined) {
            book.metaDescription = String(req.body.metaDescription).trim();
        }
        if (req.body.royaltyRatePercent !== undefined) {
            book.royaltyRatePercent = parseBoundedNumber(req.body.royaltyRatePercent, book.royaltyRatePercent, 0, 100);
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
            const priceMinor = isFree
                ? 0
                : Math.round(parseBoundedNumber(req.body.priceINR, book.priceMinor / 100, 0, 500000) * 100);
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
            const previewPages = Math.round(parseBoundedNumber(req.body.samplePages, 5, 0, 30));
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
});
export const updateAdminBookStatus = asyncHandler(async (req, res) => {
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
});
export const deleteAdminBook = asyncHandler(async (req, res) => {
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
});
//# sourceMappingURL=adminBooks.controller.js.map