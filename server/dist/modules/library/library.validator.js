import { z } from 'zod';
import { READING_SHELVES } from '../../constants/index.js';
import { objectIdSchema } from '../../middleware/validate.js';
export const mergeWishlistSchema = z.object({
    bookIds: z.array(objectIdSchema).max(100),
});
export const updateShelfSchema = z.object({
    shelf: z.enum(READING_SHELVES),
});
//# sourceMappingURL=library.validator.js.map