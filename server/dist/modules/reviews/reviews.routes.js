import { Router } from 'express';
import { optionalUser, requireUser } from '../../middleware/auth.js';
import { reviewLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { deleteMyReview, listBookReviews, reportReview, toggleHelpfulReview, upsertBookReview, } from './reviews.controller.js';
import { createReviewSchema } from './reviews.validator.js';
const router = Router();
router.get('/books/:bookId/reviews', optionalUser, listBookReviews);
router.post('/books/:bookId/reviews', requireUser, reviewLimiter, validate(createReviewSchema), upsertBookReview);
router.delete('/reviews/:id', requireUser, deleteMyReview);
router.post('/reviews/:id/helpful', requireUser, toggleHelpfulReview);
router.post('/reviews/:id/report', requireUser, reviewLimiter, reportReview);
export { recalculateBookRatings } from './reviews.service.js';
export default router;
//# sourceMappingURL=reviews.routes.js.map