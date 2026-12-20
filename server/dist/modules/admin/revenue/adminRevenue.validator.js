import { z } from 'zod';
import { CURRENCIES, REVENUE_CHANNELS, REVENUE_STATUSES } from '../../../constants/index.js';
import { objectIdSchema } from '../../../middleware/validate.js';
export const revenueInputSchema = z.object({
    authorId: objectIdSchema,
    bookId: objectIdSchema,
    periodMonth: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Period must be YYYY-MM'),
    channel: z.enum(REVENUE_CHANNELS).default('bookweave_pdf'),
    unitsSold: z.coerce.number().int().min(0),
    currency: z.enum(CURRENCIES).default('INR'),
    grossAmountMinor: z.coerce.number().int().min(0),
    royaltyRatePercent: z.coerce.number().min(0).max(100),
    royaltyAmountMinor: z.coerce.number().int().min(0).optional(),
    status: z.enum(REVENUE_STATUSES).default('accrued'),
    notes: z.string().trim().max(1000).optional().default(''),
});
export const revenueUpdateSchema = revenueInputSchema.partial();
//# sourceMappingURL=adminRevenue.validator.js.map