import mongoose, { Schema } from 'mongoose';
import { CURRENCIES, ORDER_PAYMENT_PROVIDERS, ORDER_PAYMENT_STATUSES, } from '../constants/index.js';
const orderItemSchema = new Schema({
    bookId: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
    titleSnapshot: { type: String, required: true },
    authorSnapshot: { type: String, required: true },
    slugSnapshot: { type: String, required: true },
    unitPriceMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: CURRENCIES, required: true },
    quantity: { type: Number, default: 1, min: 1 },
}, { _id: false });
const orderSchema = new Schema({
    orderNumber: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], required: true },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
    exchangeRateToINR: { type: Number, default: 1 },
    subtotalMinor: { type: Number, required: true, min: 0 },
    taxLabel: { type: String, default: 'GST' },
    taxRatePercent: { type: Number, default: 0, min: 0, max: 100 },
    taxAmountMinor: { type: Number, default: 0, min: 0 },
    discountMinor: { type: Number, default: 0, min: 0 },
    totalMinor: { type: Number, required: true, min: 0 },
    billingDetails: {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, trim: true, lowercase: true },
        phone: { type: String, default: '', trim: true },
        addressLine1: { type: String, default: '', trim: true },
        city: { type: String, default: '', trim: true },
        state: { type: String, default: '', trim: true },
        postalCode: { type: String, default: '', trim: true },
        country: { type: String, default: 'India', trim: true },
        gstin: { type: String, default: '', trim: true },
    },
    paymentProvider: { type: String, enum: ORDER_PAYMENT_PROVIDERS, default: 'disabled' },
    paymentStatus: { type: String, enum: ORDER_PAYMENT_STATUSES, default: 'reserved' },
    providerOrderId: { type: String, default: '' },
    providerPaymentId: { type: String, default: '' },
    idempotencyKey: { type: String, sparse: true, unique: true },
    paidAt: { type: Date, default: null },
    adminFulfilledBy: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    notes: { type: String, default: '', trim: true, maxlength: 1000 },
}, { timestamps: true });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, createdAt: -1 });
orderSchema.index({ 'items.bookId': 1, userId: 1, paymentStatus: 1 });
export const Order = mongoose.model('Order', orderSchema);
export default Order;
//# sourceMappingURL=Order.js.map