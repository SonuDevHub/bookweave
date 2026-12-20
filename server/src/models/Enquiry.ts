import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { ENQUIRY_STATUSES, type EnquiryStatus } from '../constants/index.js'

export interface IEnquiry extends Document {
  authorName: string
  email: string
  phone: string
  bookTitle: string
  genre: string
  manuscriptStatus: string
  services: string[]
  message: string
  status: EnquiryStatus
  adminNotes: string
  assignedAdminId: Types.ObjectId | null
  locale: string
  createdAt: Date
  updatedAt: Date
}

const enquirySchema = new Schema<IEnquiry>(
  {
    authorName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, default: '', maxlength: 30 },
    bookTitle: { type: String, trim: true, default: '', maxlength: 180 },
    genre: { type: String, trim: true, default: '', maxlength: 80 },
    manuscriptStatus: { type: String, trim: true, default: '', maxlength: 80 },
    services: { type: [String], default: [] },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    adminNotes: { type: String, default: '', trim: true, maxlength: 3000 },
    assignedAdminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    locale: { type: String, default: 'en' },
  },
  { timestamps: true }
)

enquirySchema.index({ status: 1, createdAt: -1 })

export const Enquiry = mongoose.model<IEnquiry>('Enquiry', enquirySchema)
export default Enquiry
