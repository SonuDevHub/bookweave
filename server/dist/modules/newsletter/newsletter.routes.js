import { Router } from 'express';
import { z } from 'zod';
import { NewsletterSubscriber } from '../../models/NewsletterSubscriber.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { enquiryLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
const subscribeSchema = z.object({
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    locale: z.string().trim().max(10).optional().default('en'),
    source: z.string().trim().max(60).optional().default('footer'),
});
const router = Router();
router.post('/', enquiryLimiter, validate(subscribeSchema), asyncHandler(async (req, res) => {
    const { email, locale, source } = req.body;
    await NewsletterSubscriber.findOneAndUpdate({ email }, { $set: { isActive: true, locale, source, unsubscribedAt: null } }, { upsert: true, new: true });
    return res.status(201).json({
        success: true,
        message: 'You are subscribed to BookWeave releases and author notes.',
    });
}));
export default router;
//# sourceMappingURL=newsletter.routes.js.map