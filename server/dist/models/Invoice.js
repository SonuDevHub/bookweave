import mongoose, { Schema } from 'mongoose';
import { CURRENCIES } from '../constants/index.js';
const invoiceSchema = new Schema({
    invoiceNumber: { type: String, required: true, unique: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    orderNumber: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    issuedAt: { type: Date, default: Date.now },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
    sellerSnapshot: {
        legalName: { type: String, required: true },
        email: { type: String, required: true },
        address: { type: String, default: '' },
        gstin: { type: String, default: '' },
    },
    buyerSnapshot: {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String, default: '' },
        addressLine1: { type: String, default: '' },
        city: { type: String, default: '' },
        state: { type: String, default: '' },
        postalCode: { type: String, default: '' },
        country: { type: String, default: 'India' },
        gstin: { type: String, default: '' },
    },
    lineItems: [
        {
            title: { type: String, required: true },
            author: { type: String, required: true },
            quantity: { type: Number, required: true },
            unitPriceMinor: { type: Number, required: true },
        },
    ],
    subtotalMinor: { type: Number, required: true },
    taxLabel: { type: String, default: 'GST' },
    taxRatePercent: { type: Number, default: 0 },
    taxAmountMinor: { type: Number, default: 0 },
    discountMinor: { type: Number, default: 0 },
    totalMinor: { type: Number, required: true },
    paymentReference: { type: String, default: '' },
    status: { type: String, enum: ['issued', 'void', 'refunded'], default: 'issued' },
}, { timestamps: true });
invoiceSchema.index({ userId: 1, issuedAt: -1 });
export const Invoice = mongoose.model('Invoice', invoiceSchema);
export default Invoice;
//# sourceMappingURL=Invoice.js.map