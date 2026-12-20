import { z } from 'zod';
export const progressSchema = z.object({
    lastPage: z.coerce.number().int().min(1),
    totalPages: z.coerce.number().int().min(1),
});
export const bookmarkSchema = z.object({
    page: z.coerce.number().int().min(1),
    label: z.string().trim().max(120).optional().default(''),
});
//# sourceMappingURL=reader.validator.js.map