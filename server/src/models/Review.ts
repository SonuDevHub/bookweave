import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { REVIEW_STATUSES, type ReviewStatus } from '../constants/index.js'

export interface IReview extends Document {
  userId: Types.ObjectId
  bookId: Types.ObjectId
  rating: number
  title: string
  body: string
  isVerifiedPurchase: boolean
  helpfulUserIds: Types.ObjectId[]
  reportCount: number
  status: ReviewStatus
  moderationNote: string
  createdAt: Date
  updatedAt: Date
}

const reviewSchema = new Schema<IReview>(
  {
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
  },
  { timestamps: true }
)

reviewSchema.index({ userId: 1, bookId: 1 }, { unique: true })
reviewSchema.index({ bookId: 1, status: 1, createdAt: -1 })

export const Review = mongoose.model<IReview>('Review', reviewSchema)
export default Review
