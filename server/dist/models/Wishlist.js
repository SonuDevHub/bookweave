import mongoose, { Schema } from 'mongoose';
const wishlistSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookId: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
wishlistSchema.index({ userId: 1, bookId: 1 }, { unique: true });
wishlistSchema.index({ userId: 1, createdAt: -1 });
export const Wishlist = mongoose.model('Wishlist', wishlistSchema);
export default Wishlist;
//# sourceMappingURL=Wishlist.js.map