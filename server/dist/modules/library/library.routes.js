import mongoose from 'mongoose';
import { Router } from 'express';
import { z } from 'zod';
import { Wishlist } from '../../models/Wishlist.js';
import { ReadingList } from '../../models/ReadingList.js';
import { Book } from '../../models/Book.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { READING_SHELVES } from '../../constants/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { requireUser } from '../../middleware/auth.js';
import { objectIdSchema, validate } from '../../middleware/validate.js';
import { serializePublicBook } from '../books/books.helpers.js';
const router = Router();
// Wishlist
router.get('/wishlist', requireUser, asyncHandler(async (req, res) => {
    const [items, settings] = await Promise.all([
        Wishlist.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .populate('bookId')
            .lean(),
        getOrCreateSiteSettings(),
    ]);
    const books = items
        .filter((it) => it.bookId && it.bookId.isPublished)
        .map((it) => ({
        addedAt: it.createdAt,
        book: serializePublicBook(it.bookId, settings.exchangeRates),
    }));
    return res.status(200).json({ success: true, data: books });
}));
router.post('/wishlist/merge', requireUser, validate(z.object({ bookIds: z.array(objectIdSchema).max(100) })), asyncHandler(async (req, res) => {
    const validBooks = await Book.find({ _id: { $in: req.body.bookIds }, isPublished: true })
        .select('_id')
        .lean();
    if (validBooks.length > 0) {
        const uid = new mongoose.Types.ObjectId(req.user.id);
        await Wishlist.bulkWrite(validBooks.map((b) => ({
            updateOne: {
                filter: { userId: uid, bookId: b._id },
                update: { $setOnInsert: { userId: uid, bookId: b._id } },
                upsert: true,
            },
        })));
    }
    const ids = await Wishlist.find({ userId: req.user.id }).distinct('bookId');
    return res.status(200).json({ success: true, data: ids.map(String) });
}));
router.post('/wishlist/:bookId', requireUser, asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const book = await Book.findOne({ _id: bookId, isPublished: true }).select('_id').lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    await Wishlist.updateOne({ userId: req.user.id, bookId: book._id }, { $setOnInsert: { userId: req.user.id, bookId: book._id } }, { upsert: true });
    return res.status(201).json({ success: true, message: 'Added to wishlist.' });
}));
router.delete('/wishlist/:bookId', requireUser, asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    await Wishlist.deleteOne({ userId: req.user.id, bookId });
    return res.status(200).json({ success: true, message: 'Removed from wishlist.' });
}));
// Reading List & Owned Library
router.get('/library', requireUser, asyncHandler(async (req, res) => {
    const [entries, settings] = await Promise.all([
        ReadingList.find({ userId: req.user.id })
            .sort({ lastReadAt: -1, updatedAt: -1 })
            .populate('bookId')
            .lean(),
        getOrCreateSiteSettings(),
    ]);
    const data = entries
        .filter((e) => e.bookId)
        .map((e) => ({
        id: String(e._id),
        shelf: e.shelf,
        isOwned: Boolean(e.isOwned),
        lastPage: e.lastPage || 1,
        totalPages: e.totalPages || 0,
        percentComplete: e.percentComplete || 0,
        bookmarksCount: (e.bookmarks || []).length,
        lastReadAt: e.lastReadAt,
        book: serializePublicBook(e.bookId, settings.exchangeRates),
    }));
    return res.status(200).json({ success: true, data });
}));
router.put('/library/:bookId/shelf', requireUser, validate(z.object({ shelf: z.enum(READING_SHELVES) })), asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const book = await Book.findOne({ _id: bookId, isPublished: true }).select('_id').lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    const item = await ReadingList.findOneAndUpdate({ userId: req.user.id, bookId: book._id }, { $set: { shelf: req.body.shelf } }, { upsert: true, new: true }).lean();
    return res.status(200).json({
        success: true,
        message: 'Reading list updated.',
        data: { shelf: item.shelf, isOwned: item.isOwned },
    });
}));
router.delete('/library/:bookId', requireUser, asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const existing = await ReadingList.findOne({ userId: req.user.id, bookId });
    if (!existing)
        return res.status(200).json({ success: true });
    if (existing.isOwned) {
        throw AppError.badRequest('Owned eBooks stay in your library permanently.');
    }
    await existing.deleteOne();
    return res.status(200).json({ success: true, message: 'Removed from reading list.' });
}));
export default router;
//# sourceMappingURL=library.routes.js.map