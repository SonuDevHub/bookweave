import { z } from 'zod';
export const markOrderPaidSchema = z.object({
    paymentReference: z.string().trim().max(120).optional().default('MANUAL-CONFIRMED'),
});
//# sourceMappingURL=adminOrders.validator.js.map