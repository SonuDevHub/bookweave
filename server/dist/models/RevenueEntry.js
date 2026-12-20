import mongoose, { Schema } from 'mongoose';
import { CURRENCIES, REVENUE_CHANNELS, REVENUE_SOURCES, REVENUE_STATUSES, } from '../constants/index.js';
const revenueEntrySchema = new Schema({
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
}, { timestamps: true });
revenueEntrySchema.index({ authorId: 1, periodMonth: -1 });
revenueEntrySchema.index({ bookId: 1, periodMonth: -1 });
revenueEntrySchema.index({ orderId: 1 }, { unique: true, partialFilterExpression: { orderId: { $type: 'objectId' } } });
revenueEntrySchema.index({ status: 1, periodMonth: -1 });
export const RevenueEntry = mongoose.model('RevenueEntry', revenueEntrySchema);
export default RevenueEntry;
//# sourceMappingURL=RevenueEntry.js.map