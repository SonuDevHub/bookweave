import mongoose from 'mongoose';
import { Router } from 'express';
import { z } from 'zod';
import { Review } from '../../models/Review.js';
import { Book } from '../../models/Book.js';
import { Order } from '../../models/Order.js';
import { ReadingList } from '../../models/ReadingList.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { optionalUser, requireUser } from '../../middleware/auth.js';
import { reviewLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
export async function recalculateBookRatings(bookId) {
    const objectId = new mongoose.Types.ObjectId(String(bookId));
    const rows = await Review.aggregate([
        { $match: { bookId: objectId, status: 'approved' } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);
    const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalCount = 0;
    let weightedSum = 0;
    for (const row of rows) {
        const star = Number(row._id);
        if (star >= 1 && star <= 5) {
            breakdown[star] = Number(row.count);
            totalCount += Number(row.count);
            weightedSum += star * Number(row.count);
        }
    }
    const avg = totalCount > 0 ? Math.round((weightedSum / totalCount) * 100) / 100 : 0;
    await Book.updateOne({ _id: objectId }, { $set: { ratingAvg: avg, ratingCount: totalCount, ratingBreakdown: breakdown } });
}
async function computeVerifiedPurchase(userId, bookId) {
    const [paidOrder, ownedEntry] = await Promise.all([
        Order.exists({
            userId,
            'items.bookId': bookId,
            paymentStatus: 'paid',
        }),
        ReadingList.exists({
            userId,
            bookId,
            isOwned: true,
        }),
    ]);
    return Boolean(paidOrder || ownedEntry);
}
const createReviewSchema = z.object({
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(140).optional().default(''),
    body: z.string().trim().min(10, 'Review must be at least 10 characters.').max(3000),
});
const router = Router();
router.get('/books/:bookId/reviews', optionalUser, asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const sort = String(req.query.sort || 'newest');
    const sortSpec = sort === 'highest'
        ? { rating: -1, createdAt: -1 }
        : sort === 'lowest'
            ? { rating: 1, createdAt: -1 }
            : { createdAt: -1 };
    const reviews = await Review.find({ bookId, status: 'approved' })
        .sort(sortSpec)
        .limit(100)
        .populate('userId', 'name profileImage avatarColor')
        .lean();
    const currentUserId = req.user?.id || '';
    const data = reviews.map((r) => ({
        id: String(r._id),
        rating: r.rating,
        title: r.title || '',
        body: r.body,
        isVerifiedPurchase: Boolean(r.isVerifiedPurchase),
        helpfulCount: (r.helpfulUserIds || []).length,
        markedHelpful: currentUserId
            ? (r.helpfulUserIds || []).some((id) => String(id) === currentUserId)
            : false,
        isMine: currentUserId ? String(r.userId?._id || r.userId) === currentUserId : false,
        authorName: r.userId?.name || 'Reader',
        authorAvatarUrl: r.userId?.profileImage?.url || '',
        authorAvatarColor: r.userId?.avatarColor || '#5e7f49',
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
    }));
    return res.status(200).json({ success: true, data });
}));
router.post('/books/:bookId/reviews', requireUser, reviewLimiter, validate(createReviewSchema), asyncHandler(async (req, res) => {
    const bookId = String(req.params.bookId);
    if (!/^[a-fA-F0-9]{24}$/.test(bookId))
        throw AppError.badRequest('Invalid book id.');
    const book = await Book.findOne({ _id: bookId, isPublished: true }).select('_id').lean();
    if (!book)
        throw AppError.notFound('Book not found.');
    const settings = await getOrCreateSiteSettings();
    const isVerifiedPurchase = await computeVerifiedPurchase(req.user.id, bookId);
    const status = settings.autoApproveReviews ? 'approved' : 'pending';
    const existing = await Review.findOne({ userId: req.user.id, bookId: book._id });
    let review;
    if (existing) {
        existing.rating = req.body.rating;
        existing.title = req.body.title;
        existing.body = req.body.body;
        existing.isVerifiedPurchase = isVerifiedPurchase;
        existing.status = status;
        review = await existing.save();
    }
    else {
        review = await Review.create({
            userId: req.user.id,
            bookId: book._id,
            rating: req.body.rating,
            title: req.body.title,
            body: req.body.body,
            isVerifiedPurchase,
            status,
        });
    }
    await recalculateBookRatings(book._id);
    return res.status(existing ? 200 : 201).json({
        success: true,
        message: status === 'approved'
            ? 'Thank you for sharing your review.'
            : 'Review submitted for moderation.',
        data: {
            id: String(review._id),
            isVerifiedPurchase: review.isVerifiedPurchase,
            status: review.status,
        },
    });
}));
router.delete('/reviews/:id', requireUser, asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    if (!/^[a-fA-F0-9]{24}$/.test(id))
        throw AppError.badRequest('Invalid review id.');
    const review = await Review.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!review)
        throw AppError.notFound('Review not found.');
    await recalculateBookRatings(review.bookId);
    return res.status(200).json({ success: true, message: 'Review deleted.' });
}));
router.post('/reviews/:id/helpful', requireUser, asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    if (!/^[a-fA-F0-9]{24}$/.test(id))
        throw AppError.badRequest('Invalid review id.');
    const review = await Review.findById(id);
    if (!review)
        throw AppError.notFound('Review not found.');
    const uid = new mongoose.Types.ObjectId(req.user.id);
    const already = review.helpfulUserIds.some((x) => String(x) === req.user.id);
    if (already) {
        review.helpfulUserIds = review.helpfulUserIds.filter((x) => String(x) !== req.user.id);
    }
    else {
        review.helpfulUserIds.push(uid);
    }
    await review.save();
    return res.status(200).json({
        success: true,
        data: { helpfulCount: review.helpfulUserIds.length, markedHelpful: !already },
    });
}));
router.post('/reviews/:id/report', requireUser, reviewLimiter, asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    if (!/^[a-fA-F0-9]{24}$/.test(id))
        throw AppError.badRequest('Invalid review id.');
    await Review.updateOne({ _id: id }, { $inc: { reportCount: 1 } });
    return res.status(200).json({ success: true, message: 'Thank you. Our team will review this report.' });
}));
export default router;
//# sourceMappingURL=reviews.routes.js.map