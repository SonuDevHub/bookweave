import { z } from 'zod';
export const listBooksQuerySchema = z.object({
    q: z.string().trim().max(120).optional().default(''),
    genre: z.string().trim().max(80).optional().default(''),
    language: z.string().trim().max(10).optional().default(''),
    price: z.enum(['all', 'free', 'paid']).optional().default('all'),
    sort: z
        .enum(['newest', 'rating', 'title', 'price_asc', 'price_desc'])
        .optional()
        .default('newest'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(48).default(12),
});
export const physicalClickSchema = z.object({
    linkId: z.string().trim().min(1).max(60),
});
//# sourceMappingURL=books.validator.js.map