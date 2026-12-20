import { NewsletterSubscriber } from '../../models/NewsletterSubscriber.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
export const subscribeNewsletter = asyncHandler(async (req, res) => {
    const { email, locale, source } = req.body;
    await NewsletterSubscriber.findOneAndUpdate({ email }, { $set: { isActive: true, locale, source, unsubscribedAt: null } }, { upsert: true, new: true });
    return res.status(201).json({
        success: true,
        message: 'You are subscribed to BookWeave releases and author notes.',
    });
});
//# sourceMappingURL=newsletter.controller.js.map