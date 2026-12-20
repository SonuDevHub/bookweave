import rateLimit from 'express-rate-limit';
const FIFTEEN_MIN = 15 * 60 * 1000;
function makeLimiter(limit, message, windowMs = FIFTEEN_MIN) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { success: false, code: 'RATE_LIMITED', message },
    });
}
export const generalApiLimiter = makeLimiter(300, 'Too many requests. Please slow down.');
export const adminApiLimiter = makeLimiter(400, 'Too many admin requests. Please try again shortly.');
export const authLimiter = makeLimiter(15, 'Too many authentication attempts. Try again in 15 minutes.');
export const enquiryLimiter = makeLimiter(6, 'Too many enquiries submitted. Please try again later.');
export const reviewLimiter = makeLimiter(15, 'Too many review submissions. Please try again later.');
export const readerLimiter = makeLimiter(600, 'Too many reader requests. Please pause briefly.');
export const orderLimiter = makeLimiter(20, 'Too many order attempts. Please wait a moment.');
//# sourceMappingURL=rateLimit.js.map