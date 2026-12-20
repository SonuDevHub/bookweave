import mongoose, { Schema } from 'mongoose';
import { READING_SHELVES } from '../constants/index.js';
const bookmarkSchema = new Schema({
    page: { type: Number, required: true, min: 1 },
    label: { type: String, default: '', trim: true, maxlength: 120 },
    createdAt: { type: Date, default: Date.now },
}, { _id: true });
const readingListSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookId: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    shelf: { type: String, enum: READING_SHELVES, default: 'want_to_read' },
    isOwned: { type: Boolean, default: false },
    lastPage: { type: Number, default: 1, min: 1 },
    totalPages: { type: Number, default: 0, min: 0 },
    percentComplete: { type: Number, default: 0, min: 0, max: 100 },
    bookmarks: { type: [bookmarkSchema], default: [] },
    lastReadAt: { type: Date, default: null },
}, { timestamps: true });
readingListSchema.index({ userId: 1, bookId: 1 }, { unique: true });
readingListSchema.index({ userId: 1, shelf: 1, updatedAt: -1 });
export const ReadingList = mongoose.model('ReadingList', readingListSchema);
export default ReadingList;
//# sourceMappingURL=ReadingList.js.map