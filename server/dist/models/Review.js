import mongoose, { Schema } from 'mongoose';
import { REVIEW_STATUSES } from '../constants/index.js';
const reviewSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookId: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '', trim: true, maxlength: 140 },
    body: { type: String, required: true, trim: true, maxlength: 3000 },
    isVerifiedPurchase: { type: Boolean, default: false },
    helpfulUserIds: { type: [Schema.Types.ObjectId], default: [] },
    reportCount: { type: Number, default: 0 },
    status: { type: String, enum: REVIEW_STATUSES, default: 'approved' },
    moderationNote: { type: String, default: '', trim: true, maxlength: 500 },
}, { timestamps: true });
reviewSchema.index({ userId: 1, bookId: 1 }, { unique: true });
reviewSchema.index({ bookId: 1, status: 1, createdAt: -1 });
export const Review = mongoose.model('Review', reviewSchema);
export default Review;
//# sourceMappingURL=Review.js.map