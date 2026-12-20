import { Router } from 'express';
import { z } from 'zod';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { singleImageUpload } from '../../../middleware/upload.js';
import { validate } from '../../../middleware/validate.js';
import { createAdminUser, getAdminUser, listAdminUsers, updateAdminUser, updateAdminUserStatus, } from './adminUsers.controller.js';
const router = Router();
router.get('/', requirePermission('users', 'view'), listAdminUsers);
router.get('/:id', requirePermission('users', 'view'), getAdminUser);
router.post('/', requirePermission('users', 'create'), ...singleImageUpload('profileImage'), createAdminUser);
router.patch('/:id', requirePermission('users', 'edit'), ...singleImageUpload('profileImage'), updateAdminUser);
router.patch('/:id/status', requirePermission('users', 'edit'), validate(z.object({ isBlocked: z.boolean() })), updateAdminUserStatus);
export default router;
//# sourceMappingURL=adminUsers.routes.js.map