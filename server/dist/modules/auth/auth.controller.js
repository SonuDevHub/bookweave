import bcrypt from 'bcryptjs';
import { User } from '../../models/User.js';
import { Author } from '../../models/Author.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { AppError } from '../../utils/AppError.js';
import { pickAvatarColor } from '../../utils/avatarColor.js';
import { sendOtpEmail, isEmailConfigured } from '../../config/mailer.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from '../../config/cloudinary.js';
import { clearUserCookie, setUserCookie, signUserToken } from '../../middleware/auth.js';
import { issueOtp, verifyAndConsumeOtp } from '../otp/otp.service.js';
function serializeUser(user) {
    return {
        id: String(user._id),
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        profileImage: { url: user.profileImage?.url || '' },
        avatarColor: user.avatarColor || pickAvatarColor(user.email || user.name),
        isAuthor: Boolean(user.isAuthor),
        authorProfileId: user.authorProfileId ? String(user.authorProfileId) : null,
        preferredLocale: user.preferredLocale || 'en',
        preferredCurrency: user.preferredCurrency || 'INR',
        emailVerified: Boolean(user.emailVerified),
        createdAt: user.createdAt,
    };
}
export function registerDisabled(_req, _res, next) {
    next(AppError.forbidden('Public registration is disabled. Please submit a publishing enquiry so our team can create your account.'));
}
export const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    const ok = user && (await bcrypt.compare(password, user.passwordHash));
    if (!ok || !user)
        throw AppError.unauthorized('Invalid email or password.');
    if (user.isBlocked) {
        throw AppError.forbidden('Your account has been suspended. Please contact support.');
    }
    user.lastLoginAt = new Date();
    if (!user.avatarColor)
        user.avatarColor = pickAvatarColor(user.email);
    await user.save();
    const token = signUserToken(user._id.toString(), user.tokenVersion);
    setUserCookie(res, token);
    return res.status(200).json({
        success: true,
        message: 'Signed in successfully.',
        data: { user: serializeUser(user) },
    });
});
export function logoutUser(_req, res) {
    clearUserCookie(res);
    return res.status(200).json({ success: true, message: 'Signed out successfully.' });
}
export const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).lean();
    if (!user)
        throw AppError.notFound('Account not found.');
    let authorProfile = null;
    if (user.authorProfileId) {
        authorProfile = await Author.findById(user.authorProfileId)
            .select('name slug designation bio profileImage websiteUrl socialLinks payoutDetails')
            .lean();
    }
    return res.status(200).json({
        success: true,
        data: { user: serializeUser(user), authorProfile },
    });
});
export const updateMe = asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.user.id, { $set: req.body }, { new: true, runValidators: true });
    if (!user)
        throw AppError.notFound('Account not found.');
    return res.status(200).json({
        success: true,
        message: 'Profile updated.',
        data: { user: serializeUser(user) },
    });
});
export const uploadAvatar = asyncHandler(async (req, res) => {
    if (!req.file)
        throw AppError.badRequest('Please select a photo to upload.');
    const user = await User.findById(req.user.id);
    if (!user)
        throw AppError.notFound('Account not found.');
    const oldPublicId = user.profileImage?.publicId;
    user.profileImage = await uploadImageBuffer(req.file.buffer, 'bookweave/avatars');
    await user.save();
    if (oldPublicId)
        await deleteCloudinaryAsset(oldPublicId);
    return res.status(200).json({
        success: true,
        message: 'Profile photo updated.',
        data: { user: serializeUser(user) },
    });
});
export const deleteAvatar = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user)
        throw AppError.notFound('Account not found.');
    const oldPublicId = user.profileImage?.publicId;
    user.profileImage = { url: '', publicId: '' };
    await user.save();
    if (oldPublicId)
        await deleteCloudinaryAsset(oldPublicId);
    return res.status(200).json({
        success: true,
        message: 'Profile photo removed.',
        data: { user: serializeUser(user) },
    });
});
export const changePassword = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user)
        throw AppError.notFound('Account not found.');
    const ok = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
    if (!ok)
        throw AppError.badRequest('Current password is incorrect.');
    user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    user.tokenVersion += 1;
    await user.save();
    setUserCookie(res, signUserToken(user._id.toString(), user.tokenVersion));
    return res.status(200).json({ success: true, message: 'Password updated successfully.' });
});
export const verifyEmail = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;
    await verifyAndConsumeOtp({ email, purpose: 'user_email_verification', otp });
    const user = await User.findOneAndUpdate({ email }, { $set: { emailVerified: true } }, { new: true });
    if (!user)
        throw AppError.notFound('Account not found.');
    return res.status(200).json({
        success: true,
        message: 'Email verified successfully.',
        data: { user: serializeUser(user) },
    });
});
export const resendVerification = asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user && !user.emailVerified && isEmailConfigured()) {
        const { otp } = await issueOtp({
            ownerType: 'user',
            ownerId: user._id.toString(),
            email: user.email,
            purpose: 'user_email_verification',
            requestIp: req.ip,
        });
        await sendOtpEmail(user.email, otp, 'email_verify');
    }
    return res.status(200).json({
        success: true,
        message: 'If your account requires verification, a new code has been sent.',
    });
});
export const forgotPassword = asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user && isEmailConfigured()) {
        try {
            const { otp } = await issueOtp({
                ownerType: 'user',
                ownerId: user._id.toString(),
                email: user.email,
                purpose: 'user_password_reset',
                requestIp: req.ip,
            });
            await sendOtpEmail(user.email, otp, 'user_reset');
        }
        catch (err) {
            console.error('[Auth] Reset OTP email error:', err.message);
        }
    }
    return res.status(200).json({
        success: true,
        message: 'If an account with this email exists, a reset code has been sent.',
    });
});
export const resetPassword = asyncHandler(async (req, res) => {
    const { email, otp, password } = req.body;
    await verifyAndConsumeOtp({ email, purpose: 'user_password_reset', otp });
    const user = await User.findOne({ email });
    if (!user)
        throw AppError.notFound('Account not found.');
    user.passwordHash = await bcrypt.hash(password, 12);
    user.tokenVersion += 1;
    await user.save();
    clearUserCookie(res);
    return res.status(200).json({
        success: true,
        message: 'Password updated successfully. Please sign in.',
    });
});
//# sourceMappingURL=auth.controller.js.map