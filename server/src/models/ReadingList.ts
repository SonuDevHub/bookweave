import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { READING_SHELVES, type ReadingShelf } from '../constants/index.js'

export interface IBookmark {
  _id?: Types.ObjectId
  page: number
  label: string
  createdAt: Date
}

export interface IReadingList extends Document {
  userId: Types.ObjectId
  bookId: Types.ObjectId
  shelf: ReadingShelf
  isOwned: boolean
  lastPage: number
  totalPages: number
  percentComplete: number
  bookmarks: IBookmark[]
  lastReadAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const bookmarkSchema = new Schema<IBookmark>(
  {
    page: { type: Number, required: true, min: 1 },
    label: { type: String, default: '', trim: true, maxlength: 120 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
)

const readingListSchema = new Schema<IReadingList>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookId: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    shelf: { type: String, enum: READING_SHELVES, default: 'want_to_read' },
    isOwned: { type: Boolean, default: false },
    lastPage: { type: Number, default: 1, min: 1 },
    totalPages: { type: Number, default: 0, min: 0 },
    percentComplete: { type: Number, default: 0, min: 0, max: 100 },
    bookmarks: { type: [bookmarkSchema], default: [] },
    lastReadAt: { type: Date, default: null },
  },
  { timestamps: true }
)

readingListSchema.index({ userId: 1, bookId: 1 }, { unique: true })
readingListSchema.index({ userId: 1, shelf: 1, updatedAt: -1 })

export const ReadingList = mongoose.model<IReadingList>('ReadingList', readingListSchema)
export default ReadingList
