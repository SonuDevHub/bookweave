import { z } from 'zod';
import { CURRENCIES } from '../../constants/index.js';
import { objectIdSchema } from '../../middleware/validate.js';
export const createOrderSchema = z.object({
    bookId: objectIdSchema,
    currency: z.enum(CURRENCIES).optional().default('INR'),
    idempotencyKey: z.string().trim().max(100).optional(),
    billingDetails: z.object({
        name: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
        phone: z.string().trim().max(30).optional().default(''),
        addressLine1: z.string().trim().max(200).optional().default(''),
        city: z.string().trim().max(80).optional().default(''),
        state: z.string().trim().max(80).optional().default(''),
        postalCode: z.string().trim().max(20).optional().default(''),
        country: z.string().trim().max(80).optional().default('India'),
        gstin: z.string().trim().max(30).optional().default(''),
    }),
    notes: z.string().trim().max(500).optional().default(''),
});
//# sourceMappingURL=orders.validator.js.map