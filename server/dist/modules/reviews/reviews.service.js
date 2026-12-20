import mongoose from 'mongoose';
import { Review } from '../../models/Review.js';
import { Book } from '../../models/Book.js';
import { Order } from '../../models/Order.js';
import { ReadingList } from '../../models/ReadingList.js';
export async function recalculateBookRatings(bookId) {
    const objectId = new mongoose.Types.ObjectId(String(bookId));
    const rows = await Review.aggregate([
        { $match: { bookId: objectId, status: 'approved' } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);
    const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalCount = 0;
    let weightedSum = 0;
    for (const row of rows) {
        const star = Number(row._id);
        if (star >= 1 && star <= 5) {
            breakdown[star] = Number(row.count);
            totalCount += Number(row.count);
            weightedSum += star * Number(row.count);
        }
    }
    const avg = totalCount > 0 ? Math.round((weightedSum / totalCount) * 100) / 100 : 0;
    await Book.updateOne({ _id: objectId }, { $set: { ratingAvg: avg, ratingCount: totalCount, ratingBreakdown: breakdown } });
}
export async function computeVerifiedPurchase(userId, bookId) {
    const [paidOrder, ownedEntry] = await Promise.all([
        Order.exists({ userId, 'items.bookId': bookId, paymentStatus: 'paid' }),
        ReadingList.exists({ userId, bookId, isOwned: true }),
    ]);
    return Boolean(paidOrder || ownedEntry);
}
//# sourceMappingURL=reviews.service.js.map