import { Author } from '../../../models/Author.js';
import { Book } from '../../../models/Book.js';
import { Payout } from '../../../models/Payout.js';
import { CLOUDINARY_FOLDERS } from '../../../constants/index.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { generateUniqueSlug } from '../../../utils/slugify.js';
import { escapeRegex, isSafeHttpUrl } from '../../../utils/security.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from '../../../config/cloudinary.js';
import { invalidateSeoCache } from '../../seo/seo.service.js';
import { parsePaging } from '../admin.utils.js';
export const listAdminAuthors = asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = { isDeleted: { $ne: true } };
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ name: rx }, { designation: rx }, { bio: rx }];
    }
    if (req.query.isFeatured === 'true' || req.query.isFeatured === 'false') {
        filter.isFeatured = req.query.isFeatured === 'true';
    }
    const [authors, totalCount, counts] = await Promise.all([
        Author.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Author.countDocuments(filter),
        Book.aggregate([{ $group: { _id: { $toLower: '$author' }, count: { $sum: 1 } } }]),
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), Number(c.count)]));
    return res.status(200).json({
        success: true,
        data: authors.map((a) => ({ ...a, bookCount: countMap.get(a.name.toLowerCase()) || 0 })),
        totalCount,
        page,
        limit,
    });
});
export const getAdminAuthor = asyncHandler(async (req, res) => {
    const author = await Author.findOne({ _id: req.params.id, isDeleted: { $ne: true } }).lean();
    if (!author)
        throw AppError.notFound('Author not found.');
    const [books, payouts] = await Promise.all([
        Book.find({ $or: [{ authorRef: author._id }, { author: author.name }] })
            .sort({ createdAt: -1 })
            .lean(),
        Payout.find({ authorId: author._id }).sort({ createdAt: -1 }).lean(),
    ]);
    return res.status(200).json({ success: true, data: { ...author, books, payouts } });
});
export const createAdminAuthor = asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    if (!name)
        throw AppError.badRequest('Author name is required.');
    const dup = await Author.exists({
        name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' },
        isDeleted: { $ne: true },
    });
    if (dup)
        throw AppError.conflict('An author with this name already exists.');
    const profileImage = req.file
        ? await uploadImageBuffer(req.file.buffer, CLOUDINARY_FOLDERS.AUTHORS)
        : { url: '', publicId: '' };
    const slug = await generateUniqueSlug(name, async (c) => Boolean(await Author.exists({ slug: c })));
    const author = await Author.create({
        name,
        slug,
        designation: String(req.body.designation || '').trim(),
        bio: String(req.body.bio || '').trim(),
        websiteUrl: isSafeHttpUrl(String(req.body.websiteUrl || '')) ? String(req.body.websiteUrl) : '',
        isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
        profileImage,
    });
    invalidateSeoCache();
    return res.status(201).json({ success: true, message: 'Author created.', data: author });
});
export const updateAdminAuthor = asyncHandler(async (req, res) => {
    const author = await Author.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
    if (!author)
        throw AppError.notFound('Author not found.');
    const oldName = author.name;
    if (req.body.name)
        author.name = String(req.body.name).trim();
    if (req.body.designation !== undefined)
        author.designation = String(req.body.designation).trim();
    if (req.body.bio !== undefined)
        author.bio = String(req.body.bio).trim();
    if (req.body.isFeatured !== undefined) {
        author.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    }
    if (req.body.websiteUrl !== undefined) {
        const w = String(req.body.websiteUrl).trim();
        author.websiteUrl = !w ? '' : isSafeHttpUrl(w) ? w : author.websiteUrl;
    }
    if (req.file) {
        const oldPublicId = author.profileImage?.publicId;
        author.profileImage = await uploadImageBuffer(req.file.buffer, CLOUDINARY_FOLDERS.AUTHORS);
        if (oldPublicId)
            await deleteCloudinaryAsset(oldPublicId);
    }
    await author.save();
    if (oldName !== author.name) {
        await Book.updateMany({ authorRef: author._id }, { $set: { author: author.name } });
    }
    invalidateSeoCache();
    return res.status(200).json({ success: true, message: 'Author updated.', data: author });
});
export const deleteAdminAuthor = asyncHandler(async (req, res) => {
    const author = await Author.findOne({ _id: req.params.id, isDeleted: { $ne: true } });
    if (!author)
        throw AppError.notFound('Author not found.');
    const oldPublicId = author.profileImage?.publicId;
    author.isDeleted = true;
    await author.save();
    if (oldPublicId)
        await deleteCloudinaryAsset(oldPublicId);
    invalidateSeoCache();
    return res.status(200).json({ success: true, message: 'Author removed.' });
});
//# sourceMappingURL=adminAuthors.controller.js.map