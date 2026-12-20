import { Router } from 'express';
import { requireAdmin } from '../../middleware/adminAuth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { singleImageUpload } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import { changeAdminPassword, deleteAdminAvatar, forgotAdminPassword, getAdminMe, loginAdmin, logoutAdmin, resetAdminPassword, updateAdminProfile, uploadAdminAvatar, } from './adminAuth.controller.js';
import { adminChangePasswordSchema, adminForgotSchema, adminLoginSchema, adminResetSchema, adminUpdateProfileSchema, } from './adminAuth.validator.js';
const router = Router();
router.post('/login', authLimiter, validate(adminLoginSchema), loginAdmin);
router.post('/logout', logoutAdmin);
router.post('/forgot-password', authLimiter, validate(adminForgotSchema), forgotAdminPassword);
router.post('/reset-password', authLimiter, validate(adminResetSchema), resetAdminPassword);
router.get('/me', requireAdmin, getAdminMe);
router.patch('/profile', requireAdmin, validate(adminUpdateProfileSchema), updateAdminProfile);
router.post('/profile/avatar', requireAdmin, ...singleImageUpload('avatar'), uploadAdminAvatar);
router.delete('/profile/avatar', requireAdmin, deleteAdminAvatar);
router.patch('/password', requireAdmin, validate(adminChangePasswordSchema), changeAdminPassword);
export default router;
//# sourceMappingURL=adminAuth.routes.js.map