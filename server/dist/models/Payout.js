import mongoose, { Schema } from 'mongoose';
import { CURRENCIES, PAYOUT_METHODS, PAYOUT_STATUSES, } from '../constants/index.js';
const payoutSchema = new Schema({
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
}, { timestamps: true });
payoutSchema.index({ authorId: 1, createdAt: -1 });
payoutSchema.index({ status: 1, createdAt: -1 });
export const Payout = mongoose.model('Payout', payoutSchema);
export default Payout;
//# sourceMappingURL=Payout.js.map