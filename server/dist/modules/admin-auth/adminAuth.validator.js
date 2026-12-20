import { z } from 'zod';
export const adminLoginSchema = z.object({
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(128),
});
export const adminForgotSchema = z.object({
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
});
export const adminResetSchema = z.object({
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
    password: z.string().min(8).max(128),
});
export const adminUpdateProfileSchema = z.object({
    name: z.string().trim().min(2).max(80),
    mobilePrefix: z.string().trim().max(8).optional(),
    mobile: z.string().trim().max(20).optional(),
});
export const adminChangePasswordSchema = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
});
//# sourceMappingURL=adminAuth.validator.js.map