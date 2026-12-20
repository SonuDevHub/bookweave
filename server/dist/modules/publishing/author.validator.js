import { z } from 'zod';
import { isSafeHttpUrl } from '../../utils/security.js';
export const activateAuthorSchema = z.object({
    penName: z.string().trim().min(2).max(100),
    designation: z.string().trim().max(100).optional().default('Author'),
    bio: z.string().trim().max(2500).optional().default(''),
});
export const authorProfileUpdateSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    designation: z.string().trim().max(100).optional(),
    bio: z.string().trim().max(2500).optional(),
    websiteUrl: z
        .string()
        .trim()
        .max(300)
        .optional()
        .refine((v) => !v || isSafeHttpUrl(v), 'Website URL must start with https:// or http://'),
    payoutDetails: z
        .object({
        accountHolder: z.string().trim().max(100).optional().default(''),
        bankName: z.string().trim().max(100).optional().default(''),
        accountLast4: z.string().trim().max(4).optional().default(''),
        ifscCode: z.string().trim().max(20).optional().default(''),
        upiId: z.string().trim().max(100).optional().default(''),
    })
        .optional(),
});
//# sourceMappingURL=author.validator.js.map