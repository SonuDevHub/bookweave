import mongoose from 'mongoose';
import { Review } from '../../models/Review.js';
import { Book } from '../../models/Book.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { computeVerifiedPurchase, recalculateBookRatings } from './reviews.service.js';
export const listBookReviews = asyncHandler(async (req, res) => {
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
});
export const upsertBookReview = asyncHandler(async (req, res) => {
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
});
export const deleteMyReview = asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    if (!/^[a-fA-F0-9]{24}$/.test(id))
        throw AppError.badRequest('Invalid review id.');
    const review = await Review.findOneAndDelete({ _id: id, userId: req.user.id });
    if (!review)
        throw AppError.notFound('Review not found.');
    await recalculateBookRatings(review.bookId);
    return res.status(200).json({ success: true, message: 'Review deleted.' });
});
export const toggleHelpfulReview = asyncHandler(async (req, res) => {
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
});
export const reportReview = asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    if (!/^[a-fA-F0-9]{24}$/.test(id))
        throw AppError.badRequest('Invalid review id.');
    await Review.updateOne({ _id: id }, { $inc: { reportCount: 1 } });
    return res
        .status(200)
        .json({ success: true, message: 'Thank you. Our team will review this report.' });
});
//# sourceMappingURL=reviews.controller.js.map