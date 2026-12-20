import { z } from 'zod';
import { REVIEW_STATUSES } from '../../../constants/index.js';
export const moderateReviewSchema = z.object({
    status: z.enum(REVIEW_STATUSES),
    moderationNote: z.string().trim().max(500).optional().default(''),
});
//# sourceMappingURL=adminReviews.validator.js.map