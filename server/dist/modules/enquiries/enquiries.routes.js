import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { enquiryLimiter } from '../../middleware/rateLimit.js';
import { createEnquiry } from './enquiries.controller.js';
import { createEnquirySchema } from './enquiries.validator.js';
const router = Router();
router.post('/', enquiryLimiter, validate(createEnquirySchema), createEnquiry);
export default router;
//# sourceMappingURL=enquiries.routes.js.map