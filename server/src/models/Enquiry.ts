import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { ENQUIRY_STATUSES, type EnquiryStatus } from '../constants/index.js'

export interface IEnquiry extends Document {
  authorName: string
  email: string
  phone: string
  city: string
  authorBio: string
  websiteOrSocial: string
  bookTitle: string
  genre: string
  language: string
  manuscriptStatus: string
  estimatedPages: number | null
  publishingGoal: string
  isbnStatus: string
  targetLaunchTimeline: string
  services: string[]
  message: string
  status: EnquiryStatus
  adminNotes: string
  assignedAdminId: Types.ObjectId | null
  convertedUserId: Types.ObjectId | null
  convertedAuthorId: Types.ObjectId | null
  convertedBookId: Types.ObjectId | null
  convertedAt: Date | null
  locale: string
  createdAt: Date
  updatedAt: Date
}

const enquirySchema = new Schema<IEnquiry>(
  {
    authorName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, default: '', maxlength: 30 },
    city: { type: String, trim: true, default: '', maxlength: 120 },
    authorBio: { type: String, trim: true, default: '', maxlength: 2500 },
    websiteOrSocial: { type: String, trim: true, default: '', maxlength: 300 },
    bookTitle: { type: String, trim: true, default: '', maxlength: 180 },
    genre: { type: String, trim: true, default: '', maxlength: 80 },
    language: { type: String, trim: true, lowercase: true, default: 'en', maxlength: 20 },
    manuscriptStatus: { type: String, trim: true, default: '', maxlength: 80 },
    estimatedPages: { type: Number, default: null, min: 0, max: 5000 },
    publishingGoal: { type: String, trim: true, default: '', maxlength: 80 },
    isbnStatus: { type: String, trim: true, default: '', maxlength: 80 },
    targetLaunchTimeline: { type: String, trim: true, default: '', maxlength: 80 },
    services: { type: [String], default: [] },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    adminNotes: { type: String, default: '', trim: true, maxlength: 3000 },
    assignedAdminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    convertedUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    convertedAuthorId: { type: Schema.Types.ObjectId, ref: 'Author', default: null },
    convertedBookId: { type: Schema.Types.ObjectId, ref: 'Book', default: null },
    convertedAt: { type: Date, default: null },
    locale: { type: String, default: 'en' },
  },
  { timestamps: true }
)

enquirySchema.index({ status: 1, createdAt: -1 })

export const Enquiry = mongoose.model<IEnquiry>('Enquiry', enquirySchema)
export default Enquiry
