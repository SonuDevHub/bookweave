import { Review } from '../../../models/Review.js';
import { Book } from '../../../models/Book.js';
import { User } from '../../../models/User.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { escapeRegex } from '../../../utils/security.js';
import { recalculateBookRatings } from '../../reviews/reviews.service.js';
import { parsePaging } from '../admin.utils.js';
export const listAdminReviews = asyncHandler(async (req, res) => {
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
});
export const getAdminReview = asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id)
        .populate('bookId', 'title slug author genres coverImage')
        .populate('userId', 'name email profileImage avatarColor isAuthor')
        .lean();
    if (!review)
        throw AppError.notFound('Review not found.');
    return res.status(200).json({ success: true, data: review });
});
export const moderateAdminReview = asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!review)
        throw AppError.notFound('Review not found.');
    await recalculateBookRatings(review.bookId);
    return res.status(200).json({ success: true, message: 'Review updated.', data: review });
});
export const deleteAdminReview = asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review)
        throw AppError.notFound('Review not found.');
    await recalculateBookRatings(review.bookId);
    return res.status(200).json({ success: true, message: 'Review deleted.' });
});
//# sourceMappingURL=adminReviews.controller.js.map