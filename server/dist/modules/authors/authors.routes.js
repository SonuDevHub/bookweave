import { Router } from 'express';
import { Author } from '../../models/Author.js';
import { Book } from '../../models/Book.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { serializePublicBook } from '../books/books.helpers.js';
const router = Router();
router.get('/', asyncHandler(async (_req, res) => {
    const [authors, counts] = await Promise.all([
        Author.find({ isDeleted: { $ne: true } })
            .select('name slug designation bio profileImage isFeatured websiteUrl socialLinks createdAt')
            .sort({ isFeatured: -1, createdAt: -1 })
            .lean(),
        Book.aggregate([
            { $match: { isPublished: true } },
            {
                $group: {
                    _id: { $toLower: '$author' },
                    count: { $sum: 1 },
                },
            },
        ]),
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), Number(c.count)]));
    const data = authors.map((a) => ({
        id: String(a._id),
        name: a.name,
        slug: a.slug || String(a._id),
        designation: a.designation || '',
        bio: a.bio || '',
        profileImage: { url: a.profileImage?.url || '' },
        isFeatured: Boolean(a.isFeatured),
        websiteUrl: a.websiteUrl || '',
        socialLinks: a.socialLinks || {},
        bookCount: countMap.get(a.name.toLowerCase()) || 0,
    }));
    return res.status(200).json({ success: true, count: data.length, data });
}));
router.get('/:slug', asyncHandler(async (req, res) => {
    const raw = String(req.params.slug).trim().toLowerCase();
    const settings = await getOrCreateSiteSettings();
    let author = await Author.findOne({ slug: raw, isDeleted: { $ne: true } }).lean();
    if (!author && /^[a-fA-F0-9]{24}$/.test(raw)) {
        author = await Author.findOne({ _id: raw, isDeleted: { $ne: true } }).lean();
    }
    if (!author)
        throw AppError.notFound('Author not found.');
    const books = await Book.find({
        isPublished: true,
        $or: [{ authorRef: author._id }, { author: author.name }],
    })
        .sort({ publishedAt: -1, createdAt: -1 })
        .lean();
    return res.status(200).json({
        success: true,
        data: {
            author: {
                id: String(author._id),
                name: author.name,
                slug: author.slug || String(author._id),
                designation: author.designation || '',
                bio: author.bio || '',
                profileImage: { url: author.profileImage?.url || '' },
                websiteUrl: author.websiteUrl || '',
                socialLinks: author.socialLinks || {},
            },
            books: books.map((b) => serializePublicBook(b, settings.exchangeRates)),
        },
    });
}));
export default router;
//# sourceMappingURL=authors.routes.js.map