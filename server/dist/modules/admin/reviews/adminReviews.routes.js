import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { deleteAdminReview, getAdminReview, listAdminReviews, moderateAdminReview, } from './adminReviews.controller.js';
import { moderateReviewSchema } from './adminReviews.validator.js';
const router = Router();
router.get('/', requirePermission('reviews', 'view'), listAdminReviews);
router.get('/:id', requirePermission('reviews', 'view'), getAdminReview);
router.patch('/:id/moderate', requirePermission('reviews', 'approve'), validate(moderateReviewSchema), moderateAdminReview);
router.delete('/:id', requirePermission('reviews', 'delete'), deleteAdminReview);
export default router;
//# sourceMappingURL=adminReviews.routes.js.map