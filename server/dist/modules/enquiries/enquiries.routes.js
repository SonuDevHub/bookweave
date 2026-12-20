import { Router } from 'express';
import { z } from 'zod';
import { Enquiry } from '../../models/Enquiry.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { enquiryLimiter } from '../../middleware/rateLimit.js';
import { getEnv } from '../../config/env.js';
import { sendNotificationEmail } from '../../config/mailer.js';
const createEnquirySchema = z.object({
    authorName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
    phone: z.string().trim().max(30).optional().default(''),
    city: z.string().trim().max(120).optional().default(''),
    authorBio: z.string().trim().max(2500).optional().default(''),
    websiteOrSocial: z.string().trim().max(300).optional().default(''),
    bookTitle: z.string().trim().max(180).optional().default(''),
    genre: z.string().trim().max(80).optional().default(''),
    language: z.string().trim().max(20).optional().default('en'),
    manuscriptStatus: z.string().trim().max(80).optional().default(''),
    estimatedPages: z.preprocess((v) => (v === '' || v === null || v === undefined ? null : Number(v)), z.number().int().min(1).max(5000).nullable().optional().default(null)),
    publishingGoal: z.string().trim().max(80).optional().default(''),
    isbnStatus: z.string().trim().max(80).optional().default(''),
    targetLaunchTimeline: z.string().trim().max(80).optional().default(''),
    services: z.array(z.string().trim().max(80)).max(10).optional().default([]),
    message: z.string().trim().min(10, 'Please share a brief note about your book (at least 10 characters).').max(5000),
    locale: z.string().trim().max(10).optional().default('en'),
});
const router = Router();
router.post('/', enquiryLimiter, validate(createEnquirySchema), asyncHandler(async (req, res) => {
    const enquiry = await Enquiry.create(req.body);
    const env = getEnv();
    const adminRecipient = env.ENQUIRY_ADMIN_EMAIL || env.SMTP_USER;
    // Non-blocking emails — email errors never fail saved enquiries
    const tasks = [
        sendNotificationEmail({
            to: enquiry.email,
            subject: 'Your Publishing Enquiry Has Been Received | BookWeave',
            greeting: `Dear ${enquiry.authorName},`,
            heading: 'We have received your enquiry.',
            bodyParagraph: `Thank you for reaching out to BookWeave${enquiry.bookTitle ? ` regarding "${enquiry.bookTitle}"` : ''}. Our editorial team will review your project details and follow up with you shortly.`,
            highlightLabel: 'Selected Services',
            highlightValue: enquiry.services.length ? enquiry.services.join(', ') : 'General publishing enquiry',
            ctaLabel: 'Explore BookWeave',
            ctaUrl: env.normalizedSiteUrl,
        }),
    ];
    if (adminRecipient) {
        tasks.push(sendNotificationEmail({
            to: adminRecipient,
            subject: `New Publishing Enquiry — ${enquiry.authorName}`,
            greeting: 'Hello Admin,',
            heading: `New enquiry from ${enquiry.authorName}`,
            bodyParagraph: [
                `Email: ${enquiry.email}`,
                `Phone: ${enquiry.phone || 'Not provided'}`,
                `City / Country: ${enquiry.city || 'Not provided'}`,
                enquiry.websiteOrSocial ? `Website / Social: ${enquiry.websiteOrSocial}` : '',
                `Book: ${enquiry.bookTitle || 'Untitled'}`,
                `Genre: ${enquiry.genre || 'Not specified'} | Language: ${enquiry.language || 'en'}`,
                `Stage: ${enquiry.manuscriptStatus || 'Not specified'}${enquiry.estimatedPages ? ` | Est. Pages: ${enquiry.estimatedPages}` : ''}`,
                `Format: ${enquiry.publishingGoal || 'Not specified'} | ISBN: ${enquiry.isbnStatus || 'Not specified'}`,
                `Timeline: ${enquiry.targetLaunchTimeline || 'Not specified'}`,
                `Services: ${enquiry.services.join(', ') || 'General'}`,
                enquiry.authorBio ? `\nAuthor Bio:\n${enquiry.authorBio}` : '',
                `\nMessage:\n${enquiry.message}`,
            ]
                .filter(Boolean)
                .join('\n'),
            ctaLabel: 'Open Admin Panel',
            ctaUrl: `${env.normalizedSiteUrl}/admin/enquiries`,
        }));
    }
    Promise.allSettled(tasks).catch(() => { });
    return res.status(201).json({
        success: true,
        message: 'Thank you. Your enquiry has been submitted successfully.',
        data: { id: String(enquiry._id) },
    });
}));
export default router;
//# sourceMappingURL=enquiries.routes.js.map