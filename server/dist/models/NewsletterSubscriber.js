import mongoose, { Schema } from 'mongoose';
const newsletterSchema = new Schema({
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    locale: { type: String, default: 'en', maxlength: 10 },
    source: { type: String, default: 'footer', maxlength: 60 },
    isActive: { type: Boolean, default: true },
    unsubscribedAt: { type: Date, default: null },
}, { timestamps: true });
newsletterSchema.index({ isActive: 1, createdAt: -1 });
export const NewsletterSubscriber = mongoose.model('NewsletterSubscriber', newsletterSchema);
export default NewsletterSubscriber;
//# sourceMappingURL=NewsletterSubscriber.js.map