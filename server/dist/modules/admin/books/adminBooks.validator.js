import { z } from 'zod';
import { BOOK_PUBLISHING_STATUSES } from '../../../constants/index.js';
export const updateBookStatusSchema = z.object({
    publishingStatus: z.enum(BOOK_PUBLISHING_STATUSES),
    reviewNotes: z.string().trim().max(2000).optional().default(''),
});
//# sourceMappingURL=adminBooks.validator.js.map