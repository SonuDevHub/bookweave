import { Router } from 'express';
import { z } from 'zod';
import { Book } from '../../models/Book.js';
import { ReadingList } from '../../models/ReadingList.js';
import { Order } from '../../models/Order.js';
import { createLocalPdfStream, getLocalPdfStat, getSignedCloudinaryPdfUrl, } from '../../config/storage.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { optionalUser, requireUser } from '../../middleware/auth.js';
import { readerLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
const router = Router();
async function canReadFullBook(book, userId) {
    if (book.isFree || book.priceMinor === 0)
        return true;
    if (!userId)
        return false;
    if (book.submittedByUserId && String(book.submittedByUserId) === userId)
        return true;
    const [owned, paidOrder] = await Promise.all([
        ReadingList.exists({ userId, bookId: book._id, isOwned: true }),
        Order.exists({ userId, 'items.bookId': book._id, paymentStatus: 'paid' }),
    ]);
    return Boolean(owned || paidOrder);
}
async function streamPdfToResponse(req, res, fileMeta, bucket, filename) {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename.replace(/[^\w.-]/g, '_')}"`);
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    if (fileMeta.storageProvider === 'cloudinary_private') {
        const signedUrl = getSignedCloudinaryPdfUrl(fileMeta.key);
        const rangeHeader = req.headers.range;
        const upstream = await fetch(signedUrl, {
            headers: rangeHeader ? { Range: rangeHeader } : undefined,
        });
        if (!upstream.ok && upstream.status !== 206) {
            throw AppError.notFound('eBook file could not be loaded.');
        }
        res.status(upstream.status);
        const len = upstream.headers.get('content-length');
        const contentRange = upstream.headers.get('content-range');
        if (len)
            res.setHeader('Content-Length', len);
        if (contentRange)
            res.setHeader('Content-Range', contentRange);
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.end(buf);
        return;
    }
    const { fullPath, size } = await getLocalPdfStat(fileMeta.key, bucket);
    const range = req.headers.range;
    if (range) {
        const match = range.match(/bytes=(\d*)-(\d*)/);
        const start = match && match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match && match[2] ? Math.min(Number.parseInt(match[2], 10), size - 1) : size - 1;
        if (start >= size || start > end) {
            res.status(416).setHeader('Content-Range', `bytes */${size}`).end();
            return;
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        res.setHeader('Content-Length', String(end - start + 1));
        createLocalPdfStream(fullPath, { start, end }).pipe(res);
        return;
    }
    res.setHeader('Content-Length', String(size));
    createLocalPdfStream(fullPath).pipe(res);
}
router.get('/:bookIdOrSlug/meta', optionalUser, asyncHandler(async (req, res) => {
    const key = String(req.params.bookIdOrSlug).trim();
    const query = /^[a-fA-F0-9]{24}$/.test(key) ? { _id: key } : { slug: key.toLowerCase() };
    const book = await Book.findOne({ ...query, isPublished: true }).lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    const hasFullAccess = await canReadFullBook(book, req.user?.id);
    let progress = { lastPage: 1, totalPages: book.ebookFile?.pageCount || 0, percentComplete: 0, bookmarks: [] };
    if (req.user) {
        const entry = await ReadingList.findOne({ userId: req.user.id, bookId: book._id }).lean();
        if (entry) {
            progress = {
                lastPage: entry.lastPage || 1,
                totalPages: entry.totalPages || book.ebookFile?.pageCount || 0,
                percentComplete: entry.percentComplete || 0,
                bookmarks: (entry.bookmarks || []).map((b) => ({
                    id: String(b._id),
                    page: b.page,
                    label: b.label,
                    createdAt: b.createdAt,
                })),
            };
        }
    }
    return res.status(200).json({
        success: true,
        data: {
            book: {
                id: String(book._id),
                title: book.title,
                slug: book.slug,
                author: book.author,
                coverUrl: book.coverImage?.url || '',
                isFree: Boolean(book.isFree || book.priceMinor === 0),
                hasEbook: Boolean(book.ebookFile?.key),
                hasSample: Boolean(book.samplePdf?.key),
                samplePages: book.samplePdf?.previewPages || 0,
                totalPages: book.ebookFile?.pageCount || book.pageCount || 0,
                allowDownload: Boolean(book.ebookFile?.allowDownload),
            },
            access: {
                canReadFull: hasFullAccess && Boolean(book.ebookFile?.key),
                canReadSample: Boolean(book.samplePdf?.key),
                watermarkText: req.user ? `${req.user.email} • BookWeave` : 'Preview • BookWeave',
            },
            progress,
        },
    });
}));
router.get('/:bookId/stream', readerLimiter, optionalUser, asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const book = await Book.findById(bookId).lean();
    if (!book || !book.ebookFile?.key)
        throw AppError.notFound('Digital edition is not available.');
    const allowed = await canReadFullBook(book, req.user?.id);
    if (!allowed) {
        throw AppError.forbidden('Purchase this book to unlock the full digital edition.');
    }
    await streamPdfToResponse(req, res, book.ebookFile, 'ebooks', `${book.slug || 'book'}.pdf`);
}));
router.get('/:bookId/sample', readerLimiter, asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const book = await Book.findOne({ _id: bookId, isPublished: true }).lean();
    if (!book || !book.samplePdf?.key) {
        throw AppError.notFound('No preview sample is available for this book.');
    }
    await streamPdfToResponse(req, res, book.samplePdf, 'samples', `${book.slug || 'book'}-sample.pdf`);
}));
router.put('/:bookId/progress', requireUser, validate(z.object({
    lastPage: z.coerce.number().int().min(1),
    totalPages: z.coerce.number().int().min(1),
})), asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const { lastPage, totalPages } = req.body;
    const percentComplete = Math.min(100, Math.round((lastPage / totalPages) * 100));
    const shelf = percentComplete >= 98 ? 'finished' : 'currently_reading';
    await ReadingList.findOneAndUpdate({ userId: req.user.id, bookId }, {
        $set: {
            lastPage,
            totalPages,
            percentComplete,
            shelf,
            lastReadAt: new Date(),
        },
    }, { upsert: true });
    return res.status(200).json({
        success: true,
        data: { lastPage, totalPages, percentComplete, shelf },
    });
}));
router.post('/:bookId/bookmarks', requireUser, validate(z.object({
    page: z.coerce.number().int().min(1),
    label: z.string().trim().max(120).optional().default(''),
})), asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const entry = await ReadingList.findOneAndUpdate({ userId: req.user.id, bookId }, { $push: { bookmarks: { page: req.body.page, label: req.body.label || `Page ${req.body.page}` } } }, { upsert: true, new: true }).lean();
    return res.status(201).json({
        success: true,
        data: (entry.bookmarks || []).map((b) => ({
            id: String(b._id),
            page: b.page,
            label: b.label,
            createdAt: b.createdAt,
        })),
    });
}));
router.delete('/:bookId/bookmarks/:bmId', requireUser, asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    const bmId = String(req.params.bmId);
    await ReadingList.updateOne({ userId: req.user.id, bookId }, { $pull: { bookmarks: { _id: bmId } } });
    return res.status(200).json({ success: true });
}));
export default router;
//# sourceMappingURL=reader.routes.js.map