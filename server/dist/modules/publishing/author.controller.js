import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../../models/User.js';
import { Author } from '../../models/Author.js';
import { Book } from '../../models/Book.js';
import { RevenueEntry } from '../../models/RevenueEntry.js';
import { Payout } from '../../models/Payout.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { generateUniqueSlug } from '../../utils/slugify.js';
import { escapeCsvCell } from '../../utils/security.js';
import { cleanupUploadedFiles } from '../../middleware/upload.js';
import { deleteCloudinaryAsset } from '../../config/cloudinary.js';
import { deleteStoredPdf } from '../../config/storage.js';
import { parseBoundedNumber, parseGenresInput, parseJsonField, physicalLinkInputSchema, processCoverUploadFromPath, processPdfUpload, } from '../books/books.service.js';
export const activateAuthorStudio = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user)
        throw AppError.notFound('Account not found.');
    if (user.isAuthor && user.authorProfileId) {
        const existing = await Author.findById(user.authorProfileId).lean();
        return res.status(200).json({ success: true, data: { authorProfile: existing } });
    }
    const slug = await generateUniqueSlug(req.body.penName, async (cand) => Boolean(await Author.exists({ slug: cand })));
    const author = await Author.create({
        name: req.body.penName,
        slug,
        designation: req.body.designation,
        bio: req.body.bio,
        userId: user._id,
    });
    user.isAuthor = true;
    user.authorProfileId = author._id;
    await user.save();
    return res.status(201).json({
        success: true,
        message: 'Author Studio activated! You can now submit your book.',
        data: { authorProfile: author },
    });
});
export const getAuthorProfile = asyncHandler(async (req, res) => {
    const author = await Author.findById(req.user.authorProfileId).lean();
    if (!author)
        throw AppError.notFound('Author profile not found.');
    return res.status(200).json({ success: true, data: author });
});
export const updateAuthorProfile = asyncHandler(async (req, res) => {
    const author = await Author.findByIdAndUpdate(req.user.authorProfileId, { $set: req.body }, { new: true, runValidators: true }).lean();
    if (!author)
        throw AppError.notFound('Author profile not found.');
    return res.status(200).json({ success: true, message: 'Author profile updated.', data: author });
});
export const listAuthorBooks = asyncHandler(async (req, res) => {
    const books = await Book.find({
        $or: [{ submittedByUserId: req.user.id }, { authorRef: req.user.authorProfileId }],
    })
        .sort({ updatedAt: -1 })
        .lean();
    const data = books.map((b) => ({
        id: String(b._id),
        title: b.title,
        subtitle: b.subtitle,
        slug: b.slug,
        genres: Array.isArray(b.genres) && b.genres.length
            ? b.genres
            : b.genre
                ? [b.genre]
                : [],
        language: b.language,
        description: b.description,
        isbn: b.isbn,
        coverImage: { url: b.coverImage?.url || '' },
        hasEbook: Boolean(b.ebookFile?.key),
        ebookName: b.ebookFile?.originalName || '',
        pageCount: b.ebookFile?.pageCount || b.pageCount || 0,
        samplePages: b.samplePdf?.previewPages || 0,
        physicalLinks: b.physicalLinks || [],
        isFree: Boolean(b.isFree),
        priceMinor: b.priceMinor || 0,
        royaltyRatePercent: b.royaltyRatePercent,
        publishingStatus: b.publishingStatus,
        reviewNotes: b.reviewNotes || '',
        isPublished: b.isPublished,
        publishedAt: b.publishedAt,
        submittedAt: b.submittedAt,
        purchaseCount: b.purchaseCount || 0,
        ratingAvg: b.ratingAvg || 0,
        ratingCount: b.ratingCount || 0,
        updatedAt: b.updatedAt,
    }));
    return res.status(200).json({ success: true, data });
});
export const createAuthorBook = asyncHandler(async (req, res) => {
    const files = req.files || {};
    const coverFile = files.coverImage?.[0];
    const pdfFile = files.ebookPdf?.[0];
    try {
        const settings = await getOrCreateSiteSettings();
        if (!settings.allowNewAuthorSubmissions) {
            throw AppError.forbidden('New book submissions are temporarily paused.');
        }
        const title = String(req.body.title || '').trim();
        const genres = parseGenresInput(req.body.genres, req.body.genre);
        const description = String(req.body.description || '').trim();
        if (title.length < 2 || genres.length === 0 || description.length < 20) {
            throw AppError.badRequest('Title, at least one genre, and a description (20+ characters) are required.');
        }
        if (!coverFile)
            throw AppError.badRequest('Please upload a book cover image.');
        const authorProfile = await Author.findById(req.user.authorProfileId).lean();
        if (!authorProfile)
            throw AppError.notFound('Author profile not found.');
        const physicalRaw = parseJsonField(req.body.physicalLinks, []);
        const parsedLinks = z.array(physicalLinkInputSchema).max(6).safeParse(physicalRaw);
        if (!parsedLinks.success) {
            throw AppError.badRequest(parsedLinks.error.issues[0]?.message || 'Invalid physical store links.');
        }
        const isFree = req.body.isFree === 'true' || req.body.isFree === true;
        const priceINR = parseBoundedNumber(req.body.priceINR, 0, 0, 500000);
        const priceMinor = isFree ? 0 : Math.round(priceINR * 100);
        const previewPages = Math.round(parseBoundedNumber(req.body.samplePages, 5, 0, 30));
        const submitNow = req.body.submitNow === 'true' || req.body.submitNow === true;
        const slug = await generateUniqueSlug(title, async (cand) => Boolean(await Book.exists({ slug: cand })));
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
            author: authorProfile.name,
            authorRef: authorProfile._id,
            submittedByUserId: req.user.id,
            genres,
            language: String(req.body.language || 'en').trim().toLowerCase(),
            description,
            isbn: String(req.body.isbn || '').trim(),
            pageCount: pdfResult?.pageCount || Math.round(parseBoundedNumber(req.body.pageCount, 0, 0)),
            publicationYear: new Date().getFullYear(),
            coverImage,
            ...(pdfResult ? { ebookFile: pdfResult.ebookFile, samplePdf: pdfResult.samplePdf } : {}),
            physicalLinks: parsedLinks.data,
            isFree: isFree || priceMinor === 0,
            baseCurrency: 'INR',
            priceMinor,
            royaltyRatePercent: settings.defaultRoyaltyPercent,
            publishingStatus: submitNow ? 'submitted' : 'draft',
            submittedAt: submitNow ? new Date() : null,
            isPublished: false,
        });
        return res.status(201).json({
            success: true,
            message: submitNow ? 'Book submitted for editorial review!' : 'Draft saved successfully.',
            data: { id: String(book._id), slug: book.slug, publishingStatus: book.publishingStatus },
        });
    }
    finally {
        await cleanupUploadedFiles(req);
    }
});
export const updateAuthorBook = asyncHandler(async (req, res) => {
    const files = req.files || {};
    const coverFile = files.coverImage?.[0];
    const pdfFile = files.ebookPdf?.[0];
    try {
        const book = await Book.findOne({ _id: req.params.id, submittedByUserId: req.user.id });
        if (!book)
            throw AppError.notFound('Submission not found.');
        if (!['draft', 'changes_requested', 'rejected'].includes(book.publishingStatus)) {
            throw AppError.badRequest('Books currently in review or published cannot be edited directly. Contact BookWeave support for updates.');
        }
        if (req.body.title)
            book.title = String(req.body.title).trim();
        if (req.body.subtitle !== undefined)
            book.subtitle = String(req.body.subtitle).trim();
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
        if (req.body.physicalLinks !== undefined) {
            const physicalRaw = parseJsonField(req.body.physicalLinks, []);
            const parsedLinks = z.array(physicalLinkInputSchema).max(6).safeParse(physicalRaw);
            if (!parsedLinks.success) {
                throw AppError.badRequest(parsedLinks.error.issues[0]?.message || 'Invalid physical store links.');
            }
            book.physicalLinks = parsedLinks.data;
        }
        if (req.body.isFree !== undefined || req.body.priceINR !== undefined) {
            const isFree = req.body.isFree === 'true' || req.body.isFree === true;
            const priceMinor = isFree
                ? 0
                : Math.round(parseBoundedNumber(req.body.priceINR, 0, 0, 500000) * 100);
            book.isFree = isFree || priceMinor === 0;
            book.priceMinor = priceMinor;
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
            book.ebookFile = pdfResult.ebookFile;
            book.samplePdf = pdfResult.samplePdf;
            book.pageCount = pdfResult.pageCount;
        }
        if (req.body.submitNow === 'true' || req.body.submitNow === true) {
            book.publishingStatus = 'submitted';
            book.submittedAt = new Date();
        }
        await book.save();
        return res.status(200).json({
            success: true,
            message: 'Book updated.',
            data: { id: String(book._id), publishingStatus: book.publishingStatus },
        });
    }
    finally {
        await cleanupUploadedFiles(req);
    }
});
export const submitAuthorBook = asyncHandler(async (req, res) => {
    const book = await Book.findOne({ _id: req.params.id, submittedByUserId: req.user.id });
    if (!book)
        throw AppError.notFound('Book not found.');
    if (!['draft', 'changes_requested', 'rejected'].includes(book.publishingStatus)) {
        throw AppError.badRequest('This book is already submitted or published.');
    }
    book.publishingStatus = 'submitted';
    book.submittedAt = new Date();
    await book.save();
    return res.status(200).json({ success: true, message: 'Submitted for editorial review.' });
});
export const deleteAuthorDraftBook = asyncHandler(async (req, res) => {
    const book = await Book.findOne({ _id: req.params.id, submittedByUserId: req.user.id });
    if (!book)
        throw AppError.notFound('Book not found.');
    if (book.publishingStatus !== 'draft') {
        throw AppError.badRequest('Only draft submissions can be deleted.');
    }
    await Promise.allSettled([
        deleteCloudinaryAsset(book.coverImage?.publicId),
        deleteStoredPdf(book.ebookFile, 'ebooks'),
        deleteStoredPdf(book.samplePdf, 'samples'),
    ]);
    await book.deleteOne();
    return res.status(200).json({ success: true, message: 'Draft deleted.' });
});
export const getAuthorRevenueSummary = asyncHandler(async (req, res) => {
    const authorId = new mongoose.Types.ObjectId(req.user.authorProfileId);
    const [totals, monthly, byBook, payouts] = await Promise.all([
        RevenueEntry.aggregate([
            { $match: { authorId } },
            {
                $group: {
                    _id: '$status',
                    royaltyMinor: { $sum: '$royaltyAmountMinor' },
                    grossMinor: { $sum: '$grossAmountMinor' },
                    units: { $sum: '$unitsSold' },
                },
            },
        ]),
        RevenueEntry.aggregate([
            { $match: { authorId } },
            {
                $group: {
                    _id: '$periodMonth',
                    royaltyMinor: { $sum: '$royaltyAmountMinor' },
                    grossMinor: { $sum: '$grossAmountMinor' },
                    units: { $sum: '$unitsSold' },
                },
            },
            { $sort: { _id: -1 } },
            { $limit: 12 },
        ]),
        RevenueEntry.aggregate([
            { $match: { authorId } },
            {
                $group: {
                    _id: '$bookId',
                    royaltyMinor: { $sum: '$royaltyAmountMinor' },
                    grossMinor: { $sum: '$grossAmountMinor' },
                    units: { $sum: '$unitsSold' },
                },
            },
            { $lookup: { from: 'books', localField: '_id', foreignField: '_id', as: 'book' } },
            { $unwind: { path: '$book', preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    bookId: '$_id',
                    title: { $ifNull: ['$book.title', 'Untitled Book'] },
                    royaltyMinor: 1,
                    grossMinor: 1,
                    units: 1,
                },
            },
            { $sort: { royaltyMinor: -1 } },
        ]),
        Payout.find({ authorId }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);
    let totalEarnedMinor = 0;
    let pendingMinor = 0;
    let paidOutMinor = 0;
    let totalUnits = 0;
    for (const row of totals) {
        totalEarnedMinor += Number(row.royaltyMinor || 0);
        totalUnits += Number(row.units || 0);
        if (row._id === 'paid')
            paidOutMinor += Number(row.royaltyMinor || 0);
        else
            pendingMinor += Number(row.royaltyMinor || 0);
    }
    const currentMonth = new Date().toISOString().slice(0, 7);
    const thisMonthRow = monthly.find((m) => m._id === currentMonth);
    return res.status(200).json({
        success: true,
        data: {
            currency: 'INR',
            totalEarnedMinor,
            pendingMinor,
            paidOutMinor,
            totalUnits,
            thisMonthMinor: thisMonthRow ? Number(thisMonthRow.royaltyMinor) : 0,
            monthly: [...monthly].reverse(),
            byBook,
            recentPayouts: payouts,
        },
    });
});
export const listAuthorRevenueEntries = asyncHandler(async (req, res) => {
    const entries = await RevenueEntry.find({ authorId: req.user.authorProfileId })
        .sort({ periodMonth: -1, createdAt: -1 })
        .populate('bookId', 'title slug')
        .limit(200)
        .lean();
    return res.status(200).json({
        success: true,
        data: entries.map((e) => ({
            id: String(e._id),
            bookTitle: e.bookId?.title || 'Book',
            periodMonth: e.periodMonth,
            channel: e.channel,
            source: e.source,
            unitsSold: e.unitsSold,
            currency: e.currency,
            grossAmountMinor: e.grossAmountMinor,
            royaltyRatePercent: e.royaltyRatePercent,
            royaltyAmountMinor: e.royaltyAmountMinor,
            status: e.status,
            notes: e.notes,
            createdAt: e.createdAt,
        })),
    });
});
export const exportAuthorRevenueCsv = asyncHandler(async (req, res) => {
    const entries = await RevenueEntry.find({ authorId: req.user.authorProfileId })
        .sort({ periodMonth: -1, createdAt: -1 })
        .populate('bookId', 'title')
        .lean();
    const header = [
        'Month',
        'Book',
        'Channel',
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
        ...entries.map((e) => [
            e.periodMonth,
            e.bookId?.title || 'Book',
            e.channel,
            e.unitsSold,
            e.currency,
            (e.grossAmountMinor / 100).toFixed(2),
            e.royaltyRatePercent,
            (e.royaltyAmountMinor / 100).toFixed(2),
            e.status,
            e.notes,
        ]
            .map(escapeCsvCell)
            .join(',')),
    ].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="bookweave-royalty-statement.csv"');
    res.send('\uFEFF' + csv);
});
export const listAuthorPayouts = asyncHandler(async (req, res) => {
    const payouts = await Payout.find({ authorId: req.user.authorProfileId })
        .sort({ createdAt: -1 })
        .lean();
    return res.status(200).json({ success: true, data: payouts });
});
//# sourceMappingURL=author.controller.js.map