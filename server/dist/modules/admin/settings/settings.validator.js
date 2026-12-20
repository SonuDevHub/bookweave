import { z } from 'zod';
export const updateSettingsSchema = z.object({
    paymentMode: z.enum(['disabled', 'razorpay', 'stripe']).optional(),
    defaultRoyaltyPercent: z.coerce.number().min(0).max(100).optional(),
    taxEnabled: z.boolean().optional(),
    taxLabel: z.string().trim().max(20).optional(),
    taxRatePercent: z.coerce.number().min(0).max(50).optional(),
    sellerLegalName: z.string().trim().max(150).optional(),
    sellerEmail: z.string().trim().email().optional(),
    sellerAddress: z.string().trim().max(400).optional(),
    sellerGstin: z.string().trim().max(40).optional(),
    exchangeRates: z
        .object({
        USD: z.coerce.number().positive(),
        EUR: z.coerce.number().positive(),
        GBP: z.coerce.number().positive(),
    })
        .optional(),
    allowNewAuthorSubmissions: z.boolean().optional(),
    autoApproveReviews: z.boolean().optional(),
    seoDefaults: z
        .object({
        siteTitle: z.string().trim().max(160),
        siteDescription: z.string().trim().max(320),
        defaultOgImage: z.string().trim().max(500).optional().default(''),
    })
        .optional(),
});
//# sourceMappingURL=settings.validator.js.map