import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { CURRENCIES, USER_LOCALES, type Currency, type Locale } from '../constants/index.js'
import { getRandomAvatarColor } from '../utils/avatarColor.js'

export interface IUser extends Document {
  name: string
  email: string
  passwordHash: string
  phone: string
  profileImage: { url: string; publicId: string }
  avatarColor: string
  isAuthor: boolean
  authorProfileId: Types.ObjectId | null
  preferredLocale: Locale
  preferredCurrency: Currency
  emailVerified: boolean
  isBlocked: boolean
  tokenVersion: number
  lastLoginAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true },
    phone: { type: String, default: '', trim: true, maxlength: 30 },
    profileImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    avatarColor: { type: String, default: () => getRandomAvatarColor() },
    isAuthor: { type: Boolean, default: false },
    authorProfileId: { type: Schema.Types.ObjectId, ref: 'Author', default: null },
    preferredLocale: { type: String, enum: USER_LOCALES, default: 'en' },
    preferredCurrency: { type: String, enum: CURRENCIES, default: 'INR' },
    emailVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
)

userSchema.index({ isAuthor: 1, createdAt: -1 })

export const User = mongoose.model<IUser>('User', userSchema)
export default User
