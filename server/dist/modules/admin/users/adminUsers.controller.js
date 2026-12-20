import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../../../models/User.js';
import { Author } from '../../../models/Author.js';
import { Book } from '../../../models/Book.js';
import { Enquiry } from '../../../models/Enquiry.js';
import { ReadingList } from '../../../models/ReadingList.js';
import { Order } from '../../../models/Order.js';
import { Review } from '../../../models/Review.js';
import { CURRENCIES } from '../../../constants/index.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { AppError } from '../../../utils/AppError.js';
import { generateUniqueSlug } from '../../../utils/slugify.js';
import { escapeRegex } from '../../../utils/security.js';
import { pickAvatarColor } from '../../../utils/avatarColor.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from '../../../config/cloudinary.js';
import { recordAuditLog } from '../../../middleware/auditLog.js';
import { invalidateSeoCache } from '../../seo/seo.service.js';
import { parsePaging } from '../admin.utils.js';
export const listAdminUsers = asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = parsePaging(req.query);
    const filter = {};
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }
    if (req.query.isAuthor === 'true' || req.query.isAuthor === 'false') {
        filter.isAuthor = req.query.isAuthor === 'true';
    }
    if (req.query.isBlocked === 'true' || req.query.isBlocked === 'false') {
        filter.isBlocked = req.query.isBlocked === 'true';
    }
    const [users, totalCount] = await Promise.all([
        User.find(filter)
            .select('name email phone profileImage avatarColor isAuthor emailVerified isBlocked preferredLocale preferredCurrency lastLoginAt createdAt')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        User.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: users, totalCount, page, limit });
});
export const getAdminUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).select('-passwordHash').lean();
    if (!user)
        throw AppError.notFound('User not found.');
    const [library, orders, reviews, authorProfile] = await Promise.all([
        ReadingList.find({ userId: user._id }).populate('bookId', 'title slug coverImage').lean(),
        Order.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
        Review.find({ userId: user._id }).populate('bookId', 'title slug').sort({ createdAt: -1 }).lean(),
        user.authorProfileId
            ? Author.findById(user.authorProfileId)
                .select('name slug designation bio websiteUrl showOnWebsite isFeatured')
                .lean()
            : Promise.resolve(null),
    ]);
    return res
        .status(200)
        .json({ success: true, data: { ...user, authorProfile, library, orders, reviews } });
});
export const createAdminUser = asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim();
    const isAuthor = req.body.isAuthor === 'true' || req.body.isAuthor === true;
    const emailVerified = req.body.emailVerified === 'true' || req.body.emailVerified === true;
    const isBlocked = req.body.isBlocked === 'true' || req.body.isBlocked === true;
    const preferredLocale = ['en', 'hi'].includes(String(req.body.preferredLocale))
        ? String(req.body.preferredLocale)
        : 'en';
    const preferredCurrency = CURRENCIES.includes(String(req.body.preferredCurrency))
        ? String(req.body.preferredCurrency)
        : 'INR';
    const designation = String(req.body.designation || '').trim();
    const bio = String(req.body.bio || '').trim();
    const showOnWebsite = req.body.showOnWebsite !== 'false' && req.body.showOnWebsite !== false;
    if (name.length < 2)
        throw AppError.badRequest('Name must be at least 2 characters.');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw AppError.badRequest('Valid email is required.');
    }
    if (password.length < 8)
        throw AppError.badRequest('Password must be at least 8 characters.');
    const exists = await User.exists({ email });
    if (exists)
        throw AppError.conflict('A user with this email already exists.');
    const profileImage = req.file
        ? await uploadImageBuffer(req.file.buffer, 'bookweave/avatars')
        : { url: '', publicId: '' };
    const user = await User.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, 12),
        phone,
        profileImage,
        avatarColor: pickAvatarColor(email),
        isAuthor,
        emailVerified,
        isBlocked,
        preferredLocale,
        preferredCurrency,
    });
    if (isAuthor) {
        const aSlug = await generateUniqueSlug(name, async (c) => Boolean(await Author.exists({ slug: c })));
        const authorDoc = await Author.create({
            name,
            slug: aSlug,
            designation: designation || 'Author',
            bio,
            showOnWebsite,
            userId: user._id,
            profileImage,
        });
        user.authorProfileId = authorDoc._id;
        await user.save();
    }
    const enquiryId = String(req.body.enquiryId || '').trim();
    if (enquiryId && mongoose.isValidObjectId(enquiryId)) {
        const enq = await Enquiry.findById(enquiryId);
        if (enq) {
            enq.convertedUserId = user._id;
            if (user.authorProfileId)
                enq.convertedAuthorId = user.authorProfileId;
            if (!enq.convertedAt)
                enq.convertedAt = new Date();
            if (enq.status === 'new')
                enq.status = 'contacted';
            await enq.save();
        }
    }
    await recordAuditLog(req, {
        action: 'user.create',
        entityType: 'user',
        entityId: String(user._id),
        summary: `Created user "${user.email}"${isAuthor ? ' (Author)' : ''}`,
    });
    const safeUser = await User.findById(user._id).select('-passwordHash').lean();
    return res.status(201).json({ success: true, message: 'User created successfully.', data: safeUser });
});
export const updateAdminUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user)
        throw AppError.notFound('User not found.');
    const oldName = user.name;
    if (req.body.name !== undefined) {
        const name = String(req.body.name).trim();
        if (name.length < 2)
            throw AppError.badRequest('Name must be at least 2 characters.');
        user.name = name;
    }
    if (req.body.phone !== undefined)
        user.phone = String(req.body.phone).trim();
    if (req.body.preferredLocale && ['en', 'hi'].includes(String(req.body.preferredLocale))) {
        user.preferredLocale = String(req.body.preferredLocale);
    }
    if (req.body.preferredCurrency &&
        CURRENCIES.includes(String(req.body.preferredCurrency))) {
        user.preferredCurrency = String(req.body.preferredCurrency);
    }
    if (req.body.emailVerified !== undefined) {
        user.emailVerified = req.body.emailVerified === 'true' || req.body.emailVerified === true;
    }
    if (req.body.isBlocked !== undefined) {
        const nextBlocked = req.body.isBlocked === 'true' || req.body.isBlocked === true;
        if (nextBlocked !== user.isBlocked) {
            user.isBlocked = nextBlocked;
            if (nextBlocked)
                user.tokenVersion = (user.tokenVersion ?? 0) + 1;
        }
    }
    if (req.body.password !== undefined && String(req.body.password).length > 0) {
        const pwd = String(req.body.password);
        if (pwd.length < 8)
            throw AppError.badRequest('New password must be at least 8 characters.');
        user.passwordHash = await bcrypt.hash(pwd, 12);
        user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    }
    if (req.file) {
        const oldPublicId = user.profileImage?.publicId;
        user.profileImage = await uploadImageBuffer(req.file.buffer, 'bookweave/avatars');
        if (oldPublicId)
            await deleteCloudinaryAsset(oldPublicId);
    }
    if (req.body.isAuthor !== undefined) {
        user.isAuthor = req.body.isAuthor === 'true' || req.body.isAuthor === true;
    }
    const designation = req.body.designation !== undefined ? String(req.body.designation).trim() : undefined;
    const bio = req.body.bio !== undefined ? String(req.body.bio).trim() : undefined;
    const showOnWebsite = req.body.showOnWebsite !== undefined
        ? req.body.showOnWebsite !== 'false' && req.body.showOnWebsite !== false
        : undefined;
    if (user.isAuthor) {
        let authorDoc = user.authorProfileId
            ? await Author.findOne({ _id: user.authorProfileId, isDeleted: { $ne: true } })
            : null;
        if (!authorDoc) {
            authorDoc = await Author.findOne({ userId: user._id, isDeleted: { $ne: true } });
        }
        if (!authorDoc) {
            const aSlug = await generateUniqueSlug(user.name, async (c) => Boolean(await Author.exists({ slug: c })));
            authorDoc = await Author.create({
                name: user.name,
                slug: aSlug,
                designation: designation || 'Author',
                bio: bio || '',
                showOnWebsite: showOnWebsite ?? true,
                userId: user._id,
                profileImage: user.profileImage,
            });
        }
        else {
            if (user.name !== oldName && authorDoc.name === oldName) {
                authorDoc.name = user.name;
                await Book.updateMany({ authorRef: authorDoc._id }, { $set: { author: user.name } });
            }
            if (designation !== undefined)
                authorDoc.designation = designation;
            if (bio !== undefined)
                authorDoc.bio = bio;
            if (showOnWebsite !== undefined)
                authorDoc.showOnWebsite = showOnWebsite;
            if (req.file)
                authorDoc.profileImage = user.profileImage;
            await authorDoc.save();
        }
        user.authorProfileId = authorDoc._id;
    }
    await user.save();
    invalidateSeoCache();
    await recordAuditLog(req, {
        action: 'user.update',
        entityType: 'user',
        entityId: String(user._id),
        summary: `Updated user "${user.email}"`,
    });
    const safeUser = await User.findById(user._id).select('-passwordHash').lean();
    return res.status(200).json({ success: true, message: 'User updated successfully.', data: safeUser });
});
export const updateAdminUserStatus = asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { isBlocked: req.body.isBlocked }, $inc: { tokenVersion: 1 } }, { new: true }).select('name email isBlocked');
    if (!user)
        throw AppError.notFound('User not found.');
    return res.status(200).json({ success: true, message: 'User status updated.', data: user });
});
//# sourceMappingURL=adminUsers.controller.js.map