import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface IWishlist extends Document {
  userId: Types.ObjectId
  bookId: Types.ObjectId
  createdAt: Date
}

const wishlistSchema = new Schema<IWishlist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookId: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

wishlistSchema.index({ userId: 1, bookId: 1 }, { unique: true })
wishlistSchema.index({ userId: 1, createdAt: -1 })

export const Wishlist = mongoose.model<IWishlist>('Wishlist', wishlistSchema)
export default Wishlist
