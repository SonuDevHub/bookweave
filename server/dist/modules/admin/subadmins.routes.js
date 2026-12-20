import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Admin } from '../../models/Admin.js';
import { Role } from '../../models/Role.js';
import { CLOUDINARY_FOLDERS } from '../../constants/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { escapeRegex } from '../../utils/security.js';
import { getRandomAvatarColor } from '../../utils/avatarColor.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from '../../config/cloudinary.js';
import { requirePermission } from '../../middleware/adminAuth.js';
import { singleImageUpload } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import { recordAuditLog } from '../../middleware/auditLog.js';
const router = Router();
router.get('/', requirePermission('subadmins', 'view'), asyncHandler(async (req, res) => {
    const search = String(req.query.search || req.query.q || '').trim();
    const roleId = String(req.query.roleId || '').trim();
    const isActive = req.query.isActive;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = {};
    if (search) {
        const rx = new RegExp(escapeRegex(search), 'i');
        filter.$or = [{ name: rx }, { email: rx }, { mobile: rx }];
    }
    if (roleId && /^[a-fA-F0-9]{24}$/.test(roleId))
        filter.roleId = roleId;
    if (isActive === 'true' || isActive === 'false')
        filter.isActive = isActive === 'true';
    const [items, totalCount] = await Promise.all([
        Admin.find(filter)
            .select('name email mobilePrefix mobile profileImage avatarColor role roleId isSuperAdmin isActive lastLoginAt createdAt updatedAt')
            .populate('roleId', 'name slug isSystem isActive')
            .sort({ isSuperAdmin: -1, createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        Admin.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, data: items, totalCount, page, limit });
}));
router.get('/:id', requirePermission('subadmins', 'view'), asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.params.id)
        .select('name email mobilePrefix mobile profileImage avatarColor role roleId isSuperAdmin isActive lastLoginAt createdAt updatedAt createdBy')
        .populate('roleId', 'name slug description isSystem isActive permissions')
        .lean();
    if (!admin)
        throw AppError.notFound('Sub-admin not found.');
    return res.status(200).json({ success: true, data: admin });
}));
router.post('/', requirePermission('subadmins', 'create'), ...singleImageUpload('profileImage'), asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const roleId = String(req.body.roleId || '').trim();
    const mobilePrefix = String(req.body.mobilePrefix || '+91').trim();
    const mobile = String(req.body.mobile || '').trim();
    const isActive = req.body.isActive !== 'false' && req.body.isActive !== false;
    if (name.length < 2)
        throw AppError.badRequest('Name must be at least 2 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw AppError.badRequest('Enter a valid email.');
    if (password.length < 8)
        throw AppError.badRequest('Password must be at least 8 characters.');
    if (!/^[a-fA-F0-9]{24}$/.test(roleId))
        throw AppError.badRequest('Please select a valid role.');
    const [dup, roleDoc] = await Promise.all([
        Admin.exists({ email }),
        Role.findById(roleId).lean(),
    ]);
    if (dup)
        throw AppError.conflict('An admin with this email already exists.');
    if (!roleDoc)
        throw AppError.badRequest('Selected role does not exist.');
    const profileImage = req.file
        ? await uploadImageBuffer(req.file.buffer, `${CLOUDINARY_FOLDERS.AUTHORS}/avatars`)
        : { url: '', publicId: '' };
    const created = await Admin.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, 12),
        mobilePrefix,
        mobile,
        profileImage,
        avatarColor: getRandomAvatarColor(),
        role: roleDoc.isSystem && roleDoc.slug === 'super-admin' ? 'super_admin' : 'editor',
        roleId: roleDoc._id,
        isSuperAdmin: false,
        isActive,
        createdBy: req.admin.id,
    });
    await recordAuditLog(req, {
        action: 'subadmin.create',
        entityType: 'admin',
        entityId: String(created._id),
        summary: `Created sub-admin "${created.email}" with role "${roleDoc.name}"`,
    });
    return res.status(201).json({
        success: true,
        message: 'Sub-admin created successfully.',
        data: {
            _id: created._id,
            name: created.name,
            email: created.email,
            roleId: created.roleId,
            isActive: created.isActive,
        },
    });
}));
router.patch('/:id', requirePermission('subadmins', 'edit'), ...singleImageUpload('profileImage'), asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.params.id);
    if (!admin)
        throw AppError.notFound('Sub-admin not found.');
    if (admin.isSuperAdmin && !req.admin.isSuperAdmin) {
        throw AppError.forbidden('Only a Super Admin can modify a Super Admin account.');
    }
    if (req.body.name)
        admin.name = String(req.body.name).trim();
    if (req.body.mobilePrefix !== undefined)
        admin.mobilePrefix = String(req.body.mobilePrefix).trim();
    if (req.body.mobile !== undefined)
        admin.mobile = String(req.body.mobile).trim();
    if (req.body.email && req.body.email.trim().toLowerCase() !== admin.email) {
        const nextEmail = req.body.email.trim().toLowerCase();
        const dup = await Admin.exists({ _id: { $ne: admin._id }, email: nextEmail });
        if (dup)
            throw AppError.conflict('Another admin already uses this email.');
        admin.email = nextEmail;
    }
    if (req.body.roleId && !admin.isSuperAdmin) {
        const roleDoc = await Role.findById(req.body.roleId).lean();
        if (!roleDoc)
            throw AppError.badRequest('Selected role does not exist.');
        admin.roleId = roleDoc._id;
        admin.role = roleDoc.isSystem && roleDoc.slug === 'super-admin' ? 'super_admin' : 'editor';
    }
    if (req.body.isActive !== undefined && !admin.isSuperAdmin) {
        const nextActive = req.body.isActive === 'true' || req.body.isActive === true;
        if (!nextActive && String(admin._id) === req.admin.id) {
            throw AppError.badRequest('You cannot deactivate your own account.');
        }
        admin.isActive = nextActive;
        if (!nextActive)
            admin.tokenVersion += 1;
    }
    if (req.body.password && String(req.body.password).trim().length > 0) {
        const pw = String(req.body.password);
        if (pw.length < 8)
            throw AppError.badRequest('Password must be at least 8 characters.');
        admin.passwordHash = await bcrypt.hash(pw, 12);
        admin.tokenVersion += 1;
    }
    if (req.file) {
        const oldPublicId = admin.profileImage?.publicId;
        admin.profileImage = await uploadImageBuffer(req.file.buffer, `${CLOUDINARY_FOLDERS.AUTHORS}/avatars`);
        if (oldPublicId)
            await deleteCloudinaryAsset(oldPublicId);
    }
    await admin.save();
    await recordAuditLog(req, {
        action: 'subadmin.update',
        entityType: 'admin',
        entityId: String(admin._id),
        summary: `Updated sub-admin "${admin.email}"`,
    });
    return res.status(200).json({ success: true, message: 'Sub-admin updated.', data: admin });
}));
router.patch('/:id/password', requirePermission('subadmins', 'edit'), validate(z.object({ password: z.string().min(8).max(128) })), asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.params.id);
    if (!admin)
        throw AppError.notFound('Sub-admin not found.');
    if (admin.isSuperAdmin && !req.admin.isSuperAdmin) {
        throw AppError.forbidden('Only a Super Admin can change another Super Admin password.');
    }
    admin.passwordHash = await bcrypt.hash(req.body.password, 12);
    admin.tokenVersion += 1;
    await admin.save();
    await recordAuditLog(req, {
        action: 'subadmin.password_reset',
        entityType: 'admin',
        entityId: String(admin._id),
        summary: `Reset password for sub-admin "${admin.email}"`,
    });
    return res.status(200).json({ success: true, message: 'Password updated successfully.' });
}));
router.delete('/:id', requirePermission('subadmins', 'delete'), asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.params.id);
    if (!admin)
        throw AppError.notFound('Sub-admin not found.');
    if (admin.isSuperAdmin)
        throw AppError.badRequest('Super Admin account cannot be deleted.');
    if (String(admin._id) === req.admin.id) {
        throw AppError.badRequest('You cannot delete your own account.');
    }
    const oldPublicId = admin.profileImage?.publicId;
    await admin.deleteOne();
    if (oldPublicId)
        await deleteCloudinaryAsset(oldPublicId);
    await recordAuditLog(req, {
        action: 'subadmin.delete',
        entityType: 'admin',
        entityId: String(req.params.id),
        summary: `Deleted sub-admin "${admin.email}"`,
    });
    return res.status(200).json({ success: true, message: 'Sub-admin deleted.' });
}));
export default router;
//# sourceMappingURL=subadmins.routes.js.map