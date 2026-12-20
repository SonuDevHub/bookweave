import { Router } from 'express';
import { z } from 'zod';
import { Book } from '../../models/Book.js';
import { Author } from '../../models/Author.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { escapeRegex } from '../../utils/security.js';
import { validate } from '../../middleware/validate.js';
import { serializePublicBook } from './books.helpers.js';
const listQuerySchema = z.object({
    q: z.string().trim().max(120).optional().default(''),
    genre: z.string().trim().max(80).optional().default(''),
    language: z.string().trim().max(10).optional().default(''),
    price: z.enum(['all', 'free', 'paid']).optional().default('all'),
    sort: z.enum(['newest', 'rating', 'title', 'price_asc', 'price_desc']).optional().default('newest'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(48).default(12),
});
const router = Router();
router.get('/genres', asyncHandler(async (_req, res) => {
    const genres = await Book.distinct('genres', { isPublished: true });
    const cleaned = genres
        .map((g) => String(g || '').trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
    return res.status(200).json({ success: true, data: cleaned });
}));
router.get('/', validate(listQuerySchema, 'query'), asyncHandler(async (req, res) => {
    const { q, genre, language, price, sort, page, limit } = req.validatedQuery;
    const settings = await getOrCreateSiteSettings();
    const filter = { isPublished: true };
    if (q) {
        const rx = new RegExp(escapeRegex(q), 'i');
        filter.$or = [{ title: rx }, { author: rx }, { genres: rx }, { description: rx }];
    }
    if (genre && genre.toLowerCase() !== 'all') {
        const gx = new RegExp(`^${escapeRegex(genre)}$`, 'i');
        filter.genres = gx;
    }
    if (language)
        filter.language = language.toLowerCase();
    if (price === 'free')
        filter.$or = [{ isFree: true }, { priceMinor: 0 }];
    if (price === 'paid') {
        filter.isFree = false;
        filter.priceMinor = { $gt: 0 };
    }
    const sortMap = {
        newest: { publishedAt: -1, createdAt: -1 },
        rating: { ratingAvg: -1, ratingCount: -1 },
        title: { title: 1 },
        price_asc: { priceMinor: 1, publishedAt: -1 },
        price_desc: { priceMinor: -1, publishedAt: -1 },
    };
    const skip = (page - 1) * limit;
    const [items, total, genres] = await Promise.all([
        Book.find(filter).sort(sortMap[sort]).skip(skip).limit(limit).lean(),
        Book.countDocuments(filter),
        Book.distinct('genres', { isPublished: true }),
    ]);
    return res.status(200).json({
        success: true,
        data: items.map((b) => serializePublicBook(b, settings.exchangeRates)),
        meta: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
            genres: genres.map(String).filter(Boolean).sort(),
        },
    });
}));
router.get('/:slug', asyncHandler(async (req, res) => {
    const raw = String(req.params.slug).trim().toLowerCase();
    const settings = await getOrCreateSiteSettings();
    let book = await Book.findOne({ slug: raw, isPublished: true }).lean();
    if (!book && /^[a-fA-F0-9]{24}$/.test(raw)) {
        book = await Book.findOne({ _id: raw, isPublished: true }).lean();
    }
    if (!book) {
        const legacy = await Book.findOne({ previousSlugs: raw, isPublished: true })
            .select('slug')
            .lean();
        if (legacy?.slug) {
            return res.status(200).json({
                success: true,
                redirectSlug: legacy.slug,
                data: null,
            });
        }
        throw AppError.notFound('Book not found.');
    }
    // Best-effort view increment
    Book.updateOne({ _id: book._id }, { $inc: { viewCount: 1 } }).catch(() => { });
    const bookGenres = Array.isArray(book.genres) ? book.genres.filter(Boolean) : [];
    const [authorDoc, related] = await Promise.all([
        book.authorRef
            ? Author.findOne({ _id: book.authorRef, isDeleted: { $ne: true } })
                .select('name slug designation bio profileImage websiteUrl socialLinks')
                .lean()
            : null,
        Book.find({
            _id: { $ne: book._id },
            isPublished: true,
            ...(bookGenres.length ? { genres: { $in: bookGenres } } : {}),
        })
            .sort({ ratingAvg: -1, publishedAt: -1 })
            .limit(4)
            .lean(),
    ]);
    return res.status(200).json({
        success: true,
        data: {
            book: serializePublicBook(book, settings.exchangeRates),
            authorProfile: authorDoc
                ? {
                    id: String(authorDoc._id),
                    name: authorDoc.name,
                    slug: authorDoc.slug || '',
                    designation: authorDoc.designation,
                    bio: authorDoc.bio,
                    profileImage: authorDoc.profileImage,
                    websiteUrl: authorDoc.websiteUrl,
                    socialLinks: authorDoc.socialLinks,
                }
                : null,
            relatedBooks: related.map((b) => serializePublicBook(b, settings.exchangeRates)),
        },
    });
}));
router.post('/:slug/physical-click', validate(z.object({ linkId: z.string().trim().min(1).max(60) })), asyncHandler(async (req, res) => {
    const slug = String(req.params.slug).trim().toLowerCase();
    await Book.updateOne({ slug, 'physicalLinks._id': req.body.linkId }, { $inc: { 'physicalLinks.$.clickCount': 1 } });
    return res.status(200).json({ success: true });
}));
export default router;
//# sourceMappingURL=books.routes.js.map