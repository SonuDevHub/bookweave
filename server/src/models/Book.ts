import mongoose, { Schema, type Document, type Types } from 'mongoose'
import {
  BOOK_PUBLISHING_STATUSES,
  CURRENCIES,
  PHYSICAL_STORES,
  type BookPublishingStatus,
  type Currency,
  type PhysicalStore,
} from '../constants/index.js'

export interface IPhysicalLink {
  _id?: Types.ObjectId
  store: PhysicalStore
  label: string
  url: string
  clickCount: number
}

export interface IBook extends Document {
  title: string
  subtitle: string
  slug?: string
  previousSlugs: string[]
  author: string
  authorRef: Types.ObjectId | null
  submittedByUserId: Types.ObjectId | null
  genres: string[]
  language: string
  description: string
  isbn: string
  pageCount: number
  publicationYear: number | null
  edition: string
  coverImage: { url: string; publicId: string }
  ebookFile: {
    storageProvider: 'local_private' | 'cloudinary_private' | ''
    key: string
    sizeBytes: number
    originalName: string
    pageCount: number
    allowDownload: boolean
  }
  samplePdf: {
    storageProvider: 'local_private' | 'cloudinary_private' | ''
    key: string
    sizeBytes: number
    previewPages: number
  }
  physicalLinks: IPhysicalLink[]
  isFree: boolean
  baseCurrency: Currency
  priceMinor: number
  currencyOverrides: Map<string, number>
  royaltyRatePercent: number
  publishingStatus: BookPublishingStatus
  reviewNotes: string
  reviewedByAdminId: Types.ObjectId | null
  reviewedAt: Date | null
  submittedAt: Date | null
  isPublished: boolean
  publishedAt: Date | null
  metaTitle: string
  metaDescription: string
  ratingAvg: number
  ratingCount: number
  ratingBreakdown: { 1: number; 2: number; 3: number; 4: number; 5: number }
  viewCount: number
  purchaseCount: number
  createdAt: Date
  updatedAt: Date
}

const physicalLinkSchema = new Schema<IPhysicalLink>(
  {
    store: { type: String, enum: PHYSICAL_STORES, default: 'other' },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    url: { type: String, required: true, trim: true, maxlength: 500 },
    clickCount: { type: Number, default: 0 },
  },
  { _id: true }
)

const bookSchema = new Schema<IBook>(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    subtitle: { type: String, default: '', trim: true, maxlength: 240 },
    slug: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    previousSlugs: { type: [String], default: [] },
    author: { type: String, required: true, trim: true, maxlength: 120 },
    authorRef: { type: Schema.Types.ObjectId, ref: 'Author', default: null },
    submittedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    genres: { type: [String], default: [] },
    language: { type: String, default: 'en', trim: true, lowercase: true, maxlength: 10 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    isbn: { type: String, default: '', trim: true, maxlength: 32 },
    pageCount: { type: Number, default: 0, min: 0 },
    publicationYear: { type: Number, default: null },
    edition: { type: String, default: '', trim: true, maxlength: 40 },
    coverImage: {
      url: { type: String, required: true },
      publicId: { type: String, default: '' },
    },
    ebookFile: {
      storageProvider: {
        type: String,
        enum: ['local_private', 'cloudinary_private', ''],
        default: '',
      },
      key: { type: String, default: '' },
      sizeBytes: { type: Number, default: 0 },
      originalName: { type: String, default: '' },
      pageCount: { type: Number, default: 0 },
      allowDownload: { type: Boolean, default: false },
    },
    samplePdf: {
      storageProvider: {
        type: String,
        enum: ['local_private', 'cloudinary_private', ''],
        default: '',
      },
      key: { type: String, default: '' },
      sizeBytes: { type: Number, default: 0 },
      previewPages: { type: Number, default: 0 },
    },
    physicalLinks: { type: [physicalLinkSchema], default: [] },
    isFree: { type: Boolean, default: false },
    baseCurrency: { type: String, enum: CURRENCIES, default: 'INR' },
    priceMinor: { type: Number, default: 0, min: 0 },
    currencyOverrides: { type: Map, of: Number, default: new Map() },
    royaltyRatePercent: { type: Number, default: 70, min: 0, max: 100 },
    publishingStatus: {
      type: String,
      enum: BOOK_PUBLISHING_STATUSES,
      default: 'draft',
    },
    reviewNotes: { type: String, default: '', trim: true, maxlength: 2000 },
    reviewedByAdminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    reviewedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    isPublished: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    metaTitle: { type: String, default: '', trim: true, maxlength: 160 },
    metaDescription: { type: String, default: '', trim: true, maxlength: 320 },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    ratingBreakdown: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 },
    },
    viewCount: { type: Number, default: 0 },
    purchaseCount: { type: Number, default: 0 },
  },
  { timestamps: true }
)

bookSchema.index({ isPublished: 1, publishedAt: -1 })
bookSchema.index({ publishingStatus: 1, submittedAt: -1 })
bookSchema.index({ authorRef: 1 })
bookSchema.index({ submittedByUserId: 1 })
bookSchema.index({ genres: 1, isPublished: 1 })
bookSchema.index({ previousSlugs: 1 })
bookSchema.index(
  { title: 'text', author: 'text', description: 'text', genres: 'text' },
  { default_language: 'none', language_override: 'textSearchLanguage' }
)

export const Book = mongoose.model<IBook>('Book', bookSchema)
export default Book
