import bcrypt from 'bcryptjs';
import { Admin } from '../../models/Admin.js';
import { CLOUDINARY_FOLDERS } from '../../constants/index.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { pickAvatarColor } from '../../utils/avatarColor.js';
import { isEmailConfigured, sendOtpEmail } from '../../config/mailer.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from '../../config/cloudinary.js';
import { clearAdminCookie, resolveAdminPermissions, setAdminCookie, signAdminToken, } from '../../middleware/adminAuth.js';
import { recordAuditLog } from '../../middleware/auditLog.js';
import { invalidateOtp, issueOtp, verifyAndConsumeOtp } from '../otp/otp.service.js';
async function formatAdminSession(admin) {
    const rbac = await resolveAdminPermissions(admin);
    return {
        id: String(admin._id),
        name: admin.name || 'Administrator',
        email: admin.email,
        mobilePrefix: admin.mobilePrefix || '+91',
        mobile: admin.mobile || '',
        profileImage: { url: admin.profileImage?.url || '' },
        avatarColor: admin.avatarColor || pickAvatarColor(admin.email || admin.name),
        role: admin.role || 'super_admin',
        roleId: admin.roleId ? String(admin.roleId) : null,
        roleName: rbac.roleName,
        isSuperAdmin: rbac.isSuperAdmin,
        permissions: rbac.permissions,
        lastLoginAt: admin.lastLoginAt || null,
        createdAt: admin.createdAt || null,
    };
}
export const loginAdmin = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
    const valid = admin && admin.isActive !== false && (await bcrypt.compare(password, admin.passwordHash));
    if (!valid || !admin) {
        throw AppError.unauthorized('Invalid email or password.');
    }
    admin.lastLoginAt = new Date();
    if (!admin.avatarColor)
        admin.avatarColor = pickAvatarColor(admin.email);
    await admin.save();
    const sessionData = await formatAdminSession(admin);
    const token = signAdminToken(admin._id.toString(), admin.role || 'super_admin', admin.tokenVersion ?? 0);
    setAdminCookie(res, token);
    req.admin = {
        id: admin._id.toString(),
        email: admin.email,
        name: admin.name,
        role: admin.role || 'super_admin',
        roleId: sessionData.roleId,
        roleName: sessionData.roleName,
        isSuperAdmin: sessionData.isSuperAdmin,
        permissions: sessionData.permissions,
        tokenVersion: admin.tokenVersion ?? 0,
    };
    await recordAuditLog(req, {
        action: 'admin.login',
        entityType: 'admin',
        entityId: admin._id.toString(),
        summary: `Admin ${admin.email} signed in`,
    });
    return res.status(200).json({
        success: true,
        message: 'Welcome back.',
        data: { admin: sessionData },
    });
});
export function logoutAdmin(_req, res) {
    clearAdminCookie(res);
    return res.status(200).json({ success: true, message: 'Signed out.' });
}
export const forgotAdminPassword = asyncHandler(async (req, res) => {
    const generic = {
        success: true,
        message: 'If the admin account exists, an OTP has been sent.',
    };
    const admin = await Admin.findOne({ email: req.body.email, isActive: { $ne: false } });
    if (!admin)
        return res.status(200).json(generic);
    if (!isEmailConfigured()) {
        throw AppError.serviceUnavailable('Email service is not configured on the server.');
    }
    const { otp } = await issueOtp({
        ownerType: 'admin',
        ownerId: admin._id.toString(),
        email: admin.email,
        purpose: 'admin_password_reset',
        requestIp: req.ip,
    });
    try {
        await sendOtpEmail(admin.email, otp, 'admin_reset');
    }
    catch {
        await invalidateOtp(admin.email, 'admin_password_reset');
        throw AppError.serviceUnavailable('Unable to send OTP email right now.');
    }
    return res.status(200).json(generic);
});
export const resetAdminPassword = asyncHandler(async (req, res) => {
    const { email, otp, password } = req.body;
    await verifyAndConsumeOtp({ email, purpose: 'admin_password_reset', otp });
    const admin = await Admin.findOne({ email });
    if (!admin)
        throw AppError.notFound('Admin account not found.');
    admin.passwordHash = await bcrypt.hash(password, 12);
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();
    clearAdminCookie(res);
    return res.status(200).json({
        success: true,
        message: 'Password reset successful. Please sign in.',
    });
});
export const getAdminMe = asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.admin.id).lean();
    if (!admin)
        throw AppError.notFound('Admin account not found.');
    return res.status(200).json({ success: true, data: { admin: await formatAdminSession(admin) } });
});
export const updateAdminProfile = asyncHandler(async (req, res) => {
    const admin = await Admin.findByIdAndUpdate(req.admin.id, { $set: req.body }, { new: true, runValidators: true }).lean();
    if (!admin)
        throw AppError.notFound('Admin account not found.');
    await recordAuditLog(req, {
        action: 'admin.profile_update',
        entityType: 'admin',
        entityId: req.admin.id,
        summary: 'Updated admin profile',
    });
    return res.status(200).json({
        success: true,
        message: 'Profile updated.',
        data: { admin: await formatAdminSession(admin) },
    });
});
export const uploadAdminAvatar = asyncHandler(async (req, res) => {
    if (!req.file)
        throw AppError.badRequest('Please select an image file.');
    const admin = await Admin.findById(req.admin.id);
    if (!admin)
        throw AppError.notFound('Admin account not found.');
    const oldPublicId = admin.profileImage?.publicId;
    admin.profileImage = await uploadImageBuffer(req.file.buffer, `${CLOUDINARY_FOLDERS.AUTHORS}/avatars`);
    await admin.save();
    if (oldPublicId)
        await deleteCloudinaryAsset(oldPublicId);
    return res.status(200).json({
        success: true,
        message: 'Profile photo updated.',
        data: { admin: await formatAdminSession(admin) },
    });
});
export const deleteAdminAvatar = asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.admin.id);
    if (!admin)
        throw AppError.notFound('Admin account not found.');
    const oldPublicId = admin.profileImage?.publicId;
    admin.profileImage = { url: '', publicId: '' };
    await admin.save();
    if (oldPublicId)
        await deleteCloudinaryAsset(oldPublicId);
    return res.status(200).json({
        success: true,
        message: 'Profile photo removed.',
        data: { admin: await formatAdminSession(admin) },
    });
});
export const changeAdminPassword = asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.admin.id);
    if (!admin)
        throw AppError.notFound('Admin account not found.');
    const matches = await bcrypt.compare(req.body.currentPassword, admin.passwordHash);
    if (!matches)
        throw AppError.badRequest('Current password is incorrect.');
    admin.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    admin.tokenVersion = (admin.tokenVersion ?? 0) + 1;
    await admin.save();
    const newToken = signAdminToken(admin._id.toString(), admin.role, admin.tokenVersion);
    setAdminCookie(res, newToken);
    await recordAuditLog(req, {
        action: 'admin.password_change',
        entityType: 'admin',
        entityId: admin._id.toString(),
        summary: 'Changed administrator password',
    });
    return res.status(200).json({ success: true, message: 'Password changed successfully.' });
});
//# sourceMappingURL=adminAuth.controller.js.map