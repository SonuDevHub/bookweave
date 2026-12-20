import { z } from 'zod';
export const createReviewSchema = z.object({
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(140).optional().default(''),
    body: z.string().trim().min(10, 'Review must be at least 10 characters.').max(3000),
});
//# sourceMappingURL=reviews.validator.js.map