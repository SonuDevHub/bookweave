import mongoose, { Schema, type Document } from 'mongoose'

export interface INewsletterSubscriber extends Document {
  email: string
  locale: string
  source: string
  isActive: boolean
  unsubscribedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const newsletterSchema = new Schema<INewsletterSubscriber>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    locale: { type: String, default: 'en', maxlength: 10 },
    source: { type: String, default: 'footer', maxlength: 60 },
    isActive: { type: Boolean, default: true },
    unsubscribedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

newsletterSchema.index({ isActive: 1, createdAt: -1 })

export const NewsletterSubscriber = mongoose.model<INewsletterSubscriber>(
  'NewsletterSubscriber',
  newsletterSchema
)
export default NewsletterSubscriber
