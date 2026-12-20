import { z } from 'zod';
import { CURRENCIES, USER_LOCALES } from '../../constants/index.js';
export const loginSchema = z.object({
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(128),
});
export const emailOnlySchema = z.object({
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
});
export const verifyEmailSchema = z.object({
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});
export const resetPasswordSchema = z.object({
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
    password: z.string().min(8).max(128),
});
export const updateProfileSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(30).optional(),
    preferredLocale: z.enum(USER_LOCALES).optional(),
    preferredCurrency: z.enum(CURRENCIES).optional(),
});
export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(8).max(128),
});
//# sourceMappingURL=auth.validator.js.map