import { z } from 'zod';
import { CURRENCIES, PAYOUT_METHODS, PAYOUT_STATUSES } from '../../../constants/index.js';
import { objectIdSchema } from '../../../middleware/validate.js';
export const createPayoutSchema = z.object({
    authorId: objectIdSchema,
    periodLabel: z.string().trim().min(2).max(80),
    currency: z.enum(CURRENCIES).default('INR'),
    amountMinor: z.coerce.number().int().min(1),
    method: z.enum(PAYOUT_METHODS).default('bank_transfer'),
    reference: z.string().trim().max(140).optional().default(''),
    status: z.enum(PAYOUT_STATUSES).default('pending'),
    notes: z.string().trim().max(1000).optional().default(''),
    revenueEntryIds: z.array(objectIdSchema).optional().default([]),
});
export const updatePayoutSchema = z.object({
    authorId: objectIdSchema.optional(),
    periodLabel: z.string().trim().min(2).max(80).optional(),
    currency: z.enum(CURRENCIES).optional(),
    amountMinor: z.coerce.number().int().min(1).optional(),
    method: z.enum(PAYOUT_METHODS).optional(),
    status: z.enum(PAYOUT_STATUSES).optional(),
    reference: z.string().trim().max(140).optional(),
    notes: z.string().trim().max(1000).optional(),
});
//# sourceMappingURL=adminPayouts.validator.js.map