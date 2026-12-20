import { Book } from '../../models/Book.js';
import { ReadingList } from '../../models/ReadingList.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { canReadFullBook, streamPdfToResponse } from './reader.service.js';
export const getReaderMeta = asyncHandler(async (req, res) => {
    const key = String(req.params.bookIdOrSlug).trim();
    const query = /^[a-fA-F0-9]{24}$/.test(key) ? { _id: key } : { slug: key.toLowerCase() };
    const book = await Book.findOne({ ...query, isPublished: true }).lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    const hasFullAccess = await canReadFullBook(book, req.user?.id);
    let progress = {
        lastPage: 1,
        totalPages: book.ebookFile?.pageCount || 0,
        percentComplete: 0,
        bookmarks: [],
    };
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
});
export const streamFullBook = asyncHandler(async (req, res) => {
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
});
export const streamSampleBook = asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const book = await Book.findOne({ _id: bookId, isPublished: true }).lean();
    if (!book || !book.samplePdf?.key) {
        throw AppError.notFound('No preview sample is available for this book.');
    }
    await streamPdfToResponse(req, res, book.samplePdf, 'samples', `${book.slug || 'book'}-sample.pdf`);
});
export const saveReadingProgress = asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const { lastPage, totalPages } = req.body;
    const percentComplete = Math.min(100, Math.round((lastPage / totalPages) * 100));
    const shelf = percentComplete >= 98 ? 'finished' : 'currently_reading';
    await ReadingList.findOneAndUpdate({ userId: req.user.id, bookId }, { $set: { lastPage, totalPages, percentComplete, shelf, lastReadAt: new Date() } }, { upsert: true });
    return res.status(200).json({
        success: true,
        data: { lastPage, totalPages, percentComplete, shelf },
    });
});
export const addBookmark = asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const entry = await ReadingList.findOneAndUpdate({ userId: req.user.id, bookId }, {
        $push: {
            bookmarks: { page: req.body.page, label: req.body.label || `Page ${req.body.page}` },
        },
    }, { upsert: true, new: true }).lean();
    return res.status(201).json({
        success: true,
        data: (entry.bookmarks || []).map((b) => ({
            id: String(b._id),
            page: b.page,
            label: b.label,
            createdAt: b.createdAt,
        })),
    });
});
export const deleteBookmark = asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    const bmId = String(req.params.bmId);
    await ReadingList.updateOne({ userId: req.user.id, bookId }, { $pull: { bookmarks: { _id: bmId } } });
    return res.status(200).json({ success: true });
});
//# sourceMappingURL=reader.controller.js.map