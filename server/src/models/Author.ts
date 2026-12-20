import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface IAuthor extends Document {
  name: string
  slug?: string
  previousSlugs: string[]
  designation: string
  bio: string
  profileImage: { url: string; publicId: string }
  userId: Types.ObjectId | null
  websiteUrl: string
  socialLinks: {
    instagram: string
    twitter: string
    linkedin: string
  }
  payoutDetails: {
    accountHolder: string
    bankName: string
    accountLast4: string
    ifscCode: string
    upiId: string
  }
  isFeatured: boolean
  showOnWebsite: boolean
  isDeleted: boolean
  createdAt: Date
  updatedAt: Date
}

const authorSchema = new Schema<IAuthor>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    previousSlugs: { type: [String], default: [] },
    designation: { type: String, trim: true, default: '', maxlength: 100 },
    bio: { type: String, trim: true, default: '', maxlength: 2500 },
    profileImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    websiteUrl: { type: String, default: '', trim: true, maxlength: 300 },
    socialLinks: {
      instagram: { type: String, default: '', trim: true },
      twitter: { type: String, default: '', trim: true },
      linkedin: { type: String, default: '', trim: true },
    },
    payoutDetails: {
      accountHolder: { type: String, default: '', trim: true },
      bankName: { type: String, default: '', trim: true },
      accountLast4: { type: String, default: '', trim: true, maxlength: 4 },
      ifscCode: { type: String, default: '', trim: true },
      upiId: { type: String, default: '', trim: true },
    },
    isFeatured: { type: Boolean, default: false },
    showOnWebsite: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
)

authorSchema.index({ name: 1 })
authorSchema.index({ isDeleted: 1, isFeatured: -1, createdAt: -1 })
authorSchema.index({ userId: 1 })

export const Author = mongoose.model<IAuthor>('Author', authorSchema)
export default Author
