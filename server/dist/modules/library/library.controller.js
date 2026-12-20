import mongoose from 'mongoose';
import { Wishlist } from '../../models/Wishlist.js';
import { ReadingList } from '../../models/ReadingList.js';
import { Book } from '../../models/Book.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { serializePublicBook } from '../books/books.service.js';
export const listWishlist = asyncHandler(async (req, res) => {
    const [items, settings] = await Promise.all([
        Wishlist.find({ userId: req.user.id }).sort({ createdAt: -1 }).populate('bookId').lean(),
        getOrCreateSiteSettings(),
    ]);
    const books = items
        .filter((it) => it.bookId && it.bookId.isPublished)
        .map((it) => ({
        addedAt: it.createdAt,
        book: serializePublicBook(it.bookId, settings.exchangeRates),
    }));
    return res.status(200).json({ success: true, data: books });
});
export const mergeWishlist = asyncHandler(async (req, res) => {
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
});
export const addToWishlist = asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const book = await Book.findOne({ _id: bookId, isPublished: true }).select('_id').lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    await Wishlist.updateOne({ userId: req.user.id, bookId: book._id }, { $setOnInsert: { userId: req.user.id, bookId: book._id } }, { upsert: true });
    return res.status(201).json({ success: true, message: 'Added to wishlist.' });
});
export const removeFromWishlist = asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    await Wishlist.deleteOne({ userId: req.user.id, bookId });
    return res.status(200).json({ success: true, message: 'Removed from wishlist.' });
});
export const listLibrary = asyncHandler(async (req, res) => {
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
});
export const updateLibraryShelf = asyncHandler(async (req, res) => {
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
});
export const removeFromLibrary = asyncHandler(async (req, res) => {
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
});
//# sourceMappingURL=library.controller.js.map