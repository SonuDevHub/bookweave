import { z } from 'zod';
export const subscribeSchema = z.object({
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    locale: z.string().trim().max(10).optional().default('en'),
    source: z.string().trim().max(60).optional().default('footer'),
});
//# sourceMappingURL=newsletter.validator.js.map