import mongoose, { Schema } from 'mongoose';
const otpSchema = new Schema({
    ownerType: { type: String, enum: ['admin', 'user'], required: true },
    ownerId: { type: Schema.Types.ObjectId, default: null, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    purpose: {
        type: String,
        enum: ['admin_password_reset', 'user_password_reset', 'user_email_verification'],
        required: true,
    },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0, min: 0 },
    maxAttempts: { type: Number, default: 5, min: 1 },
    expiresAt: { type: Date, required: true },
    consumedAt: { type: Date, default: null },
    requestIp: { type: String, default: '', trim: true, maxlength: 64 },
}, { timestamps: true });
// Auto-remove expired OTP documents cleanly via MongoDB TTL index
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpSchema.index({ email: 1, purpose: 1, consumedAt: 1, createdAt: -1 });
export const Otp = mongoose.model('Otp', otpSchema);
export default Otp;
//# sourceMappingURL=Otp.js.map