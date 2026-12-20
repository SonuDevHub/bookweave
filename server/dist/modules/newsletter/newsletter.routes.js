import { Router } from 'express';
import { enquiryLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { subscribeNewsletter } from './newsletter.controller.js';
import { subscribeSchema } from './newsletter.validator.js';
const router = Router();
router.post('/', enquiryLimiter, validate(subscribeSchema), subscribeNewsletter);
export default router;
//# sourceMappingURL=newsletter.routes.js.map