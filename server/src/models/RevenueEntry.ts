import mongoose, { Schema, type Document, type Types } from 'mongoose'
import {
  CURRENCIES,
  REVENUE_CHANNELS,
  REVENUE_SOURCES,
  REVENUE_STATUSES,
  type Currency,
  type RevenueChannel,
  type RevenueSource,
  type RevenueStatus,
} from '../constants/index.js'

export interface IRevenueEntry extends Document {
  authorId: Types.ObjectId
  bookId: Types.ObjectId
  periodMonth: string // YYYY-MM
  channel: RevenueChannel
  source: RevenueSource
  orderId?: Types.ObjectId
  unitsSold: number
  currency: Currency
  grossAmountMinor: number
  platformFeeMinor: number
  royaltyRatePercent: number
  royaltyAmountMinor: number
  status: RevenueStatus
  payoutId: Types.ObjectId | null
  notes: string
  enteredByAdminId: Types.ObjectId | null
  createdAt: Date
  updatedAt: Date
}

const revenueEntrySchema = new Schema<IRevenueEntry>(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'Author', required: true },
    bookId: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    periodMonth: {
      type: String,
      required: true,
      match: /^\d{4}-(0[1-9]|1[0-2])$/,
    },
    channel: { type: String, enum: REVENUE_CHANNELS, default: 'bookweave_pdf' },
    source: { type: String, enum: REVENUE_SOURCES, default: 'manual_admin' },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: undefined },
    unitsSold: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
    grossAmountMinor: { type: Number, required: true, min: 0 },
    platformFeeMinor: { type: Number, default: 0, min: 0 },
    royaltyRatePercent: { type: Number, required: true, min: 0, max: 100 },
    royaltyAmountMinor: { type: Number, required: true, min: 0 },
    status: { type: String, enum: REVENUE_STATUSES, default: 'accrued' },
    payoutId: { type: Schema.Types.ObjectId, ref: 'Payout', default: null },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
    enteredByAdminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true }
)

revenueEntrySchema.index({ authorId: 1, periodMonth: -1 })
revenueEntrySchema.index({ bookId: 1, periodMonth: -1 })
revenueEntrySchema.index(
  { orderId: 1 },
  { unique: true, partialFilterExpression: { orderId: { $type: 'objectId' } } }
)
revenueEntrySchema.index({ status: 1, periodMonth: -1 })

export const RevenueEntry = mongoose.model<IRevenueEntry>('RevenueEntry', revenueEntrySchema)
export default RevenueEntry
