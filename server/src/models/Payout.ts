import mongoose, { Schema, type Document, type Types } from 'mongoose'
import {
  CURRENCIES,
  PAYOUT_METHODS,
  PAYOUT_STATUSES,
  type Currency,
  type PayoutMethod,
  type PayoutStatus,
} from '../constants/index.js'

export interface IPayout extends Document {
  payoutNumber: string
  authorId: Types.ObjectId
  periodLabel: string
  currency: Currency
  amountMinor: number
  method: PayoutMethod
  reference: string
  status: PayoutStatus
  paidAt: Date | null
  notes: string
  processedByAdminId: Types.ObjectId | null
  createdAt: Date
  updatedAt: Date
}

const payoutSchema = new Schema<IPayout>(
  {
    payoutNumber: { type: String, required: true, unique: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'Author', required: true },
    periodLabel: { type: String, required: true, trim: true, maxlength: 80 },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
    amountMinor: { type: Number, required: true, min: 0 },
    method: { type: String, enum: PAYOUT_METHODS, default: 'bank_transfer' },
    reference: { type: String, default: '', trim: true, maxlength: 140 },
    status: { type: String, enum: PAYOUT_STATUSES, default: 'pending' },
    paidAt: { type: Date, default: null },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
    processedByAdminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true }
)

payoutSchema.index({ authorId: 1, createdAt: -1 })
payoutSchema.index({ status: 1, createdAt: -1 })

export const Payout = mongoose.model<IPayout>('Payout', payoutSchema)
export default Payout
