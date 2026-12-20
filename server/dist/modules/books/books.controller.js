import { Book } from '../../models/Book.js';
import { Author } from '../../models/Author.js';
import { getOrCreateSiteSettings } from '../../models/SiteSettings.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { escapeRegex } from '../../utils/security.js';
import { serializePublicBook } from './books.service.js';
export const listPublicGenres = asyncHandler(async (_req, res) => {
    const genres = await Book.distinct('genres', { isPublished: true });
    const cleaned = genres
        .map((g) => String(g || '').trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
    return res.status(200).json({ success: true, data: cleaned });
});
export const listPublicBooks = asyncHandler(async (req, res) => {
    const { q, genre, language, price, sort, page, limit } = req.validatedQuery;
    const settings = await getOrCreateSiteSettings();
    const conditions = [{ isPublished: true }];
    if (q) {
        const rx = new RegExp(escapeRegex(q), 'i');
        conditions.push({ $or: [{ title: rx }, { author: rx }, { genres: rx }, { description: rx }] });
    }
    if (genre && genre.toLowerCase() !== 'all') {
        conditions.push({ genres: new RegExp(`^${escapeRegex(genre)}$`, 'i') });
    }
    if (language)
        conditions.push({ language: language.toLowerCase() });
    if (price === 'free')
        conditions.push({ $or: [{ isFree: true }, { priceMinor: 0 }] });
    if (price === 'paid')
        conditions.push({ isFree: false, priceMinor: { $gt: 0 } });
    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };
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
});
export const getPublicBook = asyncHandler(async (req, res) => {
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
});
export const trackPhysicalClick = asyncHandler(async (req, res) => {
    const slug = String(req.params.slug).trim().toLowerCase();
    await Book.updateOne({ slug, 'physicalLinks._id': req.body.linkId }, { $inc: { 'physicalLinks.$.clickCount': 1 } });
    return res.status(200).json({ success: true });
});
//# sourceMappingURL=books.controller.js.map