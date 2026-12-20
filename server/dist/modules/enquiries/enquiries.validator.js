import { z } from 'zod';
export const createEnquirySchema = z.object({
    authorName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    phone: z.string().trim().max(30).optional().default(''),
    city: z.string().trim().max(120).optional().default(''),
    authorBio: z.string().trim().max(2500).optional().default(''),
    websiteOrSocial: z.string().trim().max(300).optional().default(''),
    bookTitle: z.string().trim().max(180).optional().default(''),
    genre: z.string().trim().max(80).optional().default(''),
    language: z.string().trim().max(20).optional().default('en'),
    manuscriptStatus: z.string().trim().max(80).optional().default(''),
    estimatedPages: z.preprocess((v) => (v === '' || v === null || v === undefined ? null : Number(v)), z.number().int().min(1).max(5000).nullable().optional().default(null)),
    publishingGoal: z.string().trim().max(80).optional().default(''),
    isbnStatus: z.string().trim().max(80).optional().default(''),
    targetLaunchTimeline: z.string().trim().max(80).optional().default(''),
    services: z.array(z.string().trim().max(80)).max(10).optional().default([]),
    message: z
        .string()
        .trim()
        .min(10, 'Please share a brief note about your book (at least 10 characters).')
        .max(5000),
    locale: z.string().trim().max(10).optional().default('en'),
});
//# sourceMappingURL=enquiries.validator.js.map