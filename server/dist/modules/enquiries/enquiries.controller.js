import { Enquiry } from '../../models/Enquiry.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { getEnv } from '../../config/env.js';
import { sendNotificationEmail } from '../../config/mailer.js';
export const createEnquiry = asyncHandler(async (req, res) => {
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
            highlightValue: enquiry.services.length
                ? enquiry.services.join(', ')
                : 'General publishing enquiry',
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
});
//# sourceMappingURL=enquiries.controller.js.map