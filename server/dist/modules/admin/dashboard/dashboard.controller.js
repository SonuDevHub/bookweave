import { Book } from '../../../models/Book.js';
import { Author } from '../../../models/Author.js';
import { User } from '../../../models/User.js';
import { Enquiry } from '../../../models/Enquiry.js';
import { Order } from '../../../models/Order.js';
import { NewsletterSubscriber } from '../../../models/NewsletterSubscriber.js';
import { RevenueEntry } from '../../../models/RevenueEntry.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
export const getDashboardSummary = asyncHandler(async (_req, res) => {
    const [totalBooks, publishedBooks, pendingSubmissions, totalAuthors, totalUsers, totalEnquiries, newEnquiries, totalOrders, newsletterCount, revenueTotals, monthlyRevenue, recentEnquiries, pendingBooks,] = await Promise.all([
        Book.countDocuments(),
        Book.countDocuments({ isPublished: true }),
        Book.countDocuments({ publishingStatus: { $in: ['submitted', 'under_review'] } }),
        Author.countDocuments({ isDeleted: { $ne: true } }),
        User.countDocuments(),
        Enquiry.countDocuments(),
        Enquiry.countDocuments({ status: 'new' }),
        Order.countDocuments(),
        NewsletterSubscriber.countDocuments({ isActive: true }),
        RevenueEntry.aggregate([
            {
                $group: {
                    _id: '$status',
                    grossMinor: { $sum: '$grossAmountMinor' },
                    royaltyMinor: { $sum: '$royaltyAmountMinor' },
                    units: { $sum: '$unitsSold' },
                },
            },
        ]),
        RevenueEntry.aggregate([
            {
                $group: {
                    _id: '$periodMonth',
                    grossMinor: { $sum: '$grossAmountMinor' },
                    royaltyMinor: { $sum: '$royaltyAmountMinor' },
                },
            },
            { $sort: { _id: -1 } },
            { $limit: 8 },
        ]),
        Enquiry.find().sort({ createdAt: -1 }).limit(6).lean(),
        Book.find({ publishingStatus: { $in: ['submitted', 'under_review'] } })
            .sort({ submittedAt: -1 })
            .limit(5)
            .select('title author genres publishingStatus submittedAt coverImage')
            .lean(),
    ]);
    let grossRevenueMinor = 0;
    let totalRoyaltyMinor = 0;
    let unpaidRoyaltyMinor = 0;
    let unitsSold = 0;
    for (const r of revenueTotals) {
        grossRevenueMinor += Number(r.grossMinor || 0);
        totalRoyaltyMinor += Number(r.royaltyMinor || 0);
        unitsSold += Number(r.units || 0);
        if (r._id !== 'paid')
            unpaidRoyaltyMinor += Number(r.royaltyMinor || 0);
    }
    return res.status(200).json({
        success: true,
        data: {
            counts: {
                totalBooks,
                publishedBooks,
                draftBooks: totalBooks - publishedBooks,
                pendingSubmissions,
                totalAuthors,
                totalUsers,
                totalEnquiries,
                newEnquiries,
                totalOrders,
                newsletterCount,
            },
            revenue: {
                currency: 'INR',
                grossRevenueMinor,
                totalRoyaltyMinor,
                unpaidRoyaltyMinor,
                unitsSold,
                monthly: [...monthlyRevenue].reverse(),
            },
            recentEnquiries,
            pendingBooks,
        },
    });
});
//# sourceMappingURL=dashboard.controller.js.map