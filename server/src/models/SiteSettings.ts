import mongoose, { Schema, type Document } from 'mongoose'
import { DEFAULT_EXCHANGE_RATES, USER_LOCALES } from '../constants/index.js'

export interface ISiteSettings extends Document {
  key: string
  paymentMode: 'disabled' | 'razorpay' | 'stripe'
  defaultRoyaltyPercent: number
  taxEnabled: boolean
  taxLabel: string
  taxRatePercent: number
  sellerLegalName: string
  sellerEmail: string
  sellerAddress: string
  sellerGstin: string
  supportedLocales: string[]
  baseCurrency: 'INR'
  exchangeRates: {
    USD: number
    EUR: number
    GBP: number
  }
  ratesUpdatedAt: Date
  allowNewAuthorSubmissions: boolean
  autoApproveReviews: boolean
  seoDefaults: {
    siteTitle: string
    siteDescription: string
    defaultOgImage: string
  }
  updatedAt: Date
}

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, default: 'global', unique: true },
    paymentMode: { type: String, enum: ['disabled', 'razorpay', 'stripe'], default: 'disabled' },
    defaultRoyaltyPercent: { type: Number, default: 70, min: 0, max: 100 },
    taxEnabled: { type: Boolean, default: false },
    taxLabel: { type: String, default: 'GST', trim: true, maxlength: 20 },
    taxRatePercent: { type: Number, default: 0, min: 0, max: 50 },
    sellerLegalName: { type: String, default: 'BookWeave Publication', trim: true },
    sellerEmail: { type: String, default: 'contact@thebookweave.com', trim: true },
    sellerAddress: { type: String, default: 'India', trim: true },
    sellerGstin: { type: String, default: '', trim: true },
    supportedLocales: { type: [String], default: [...USER_LOCALES] },
    baseCurrency: { type: String, default: 'INR' },
    exchangeRates: {
      USD: { type: Number, default: DEFAULT_EXCHANGE_RATES.USD },
      EUR: { type: Number, default: DEFAULT_EXCHANGE_RATES.EUR },
      GBP: { type: Number, default: DEFAULT_EXCHANGE_RATES.GBP },
    },
    ratesUpdatedAt: { type: Date, default: Date.now },
    allowNewAuthorSubmissions: { type: Boolean, default: true },
    autoApproveReviews: { type: Boolean, default: true },
    seoDefaults: {
      siteTitle: { type: String, default: 'BookWeave — Independent Book Publishing & Digital Books' },
      siteDescription: {
        type: String,
        default:
          'Publish your book with BookWeave, track transparent royalties, discover independent authors, and read curated digital editions online.',
      },
      defaultOgImage: { type: String, default: '' },
    },
  },
  { timestamps: true }
)

export const SiteSettings = mongoose.model<ISiteSettings>('SiteSettings', siteSettingsSchema)

export async function getOrCreateSiteSettings(): Promise<ISiteSettings> {
  const existing = await SiteSettings.findOne({ key: 'global' })
  if (existing) return existing
  return SiteSettings.create({ key: 'global' })
}

export default SiteSettings
