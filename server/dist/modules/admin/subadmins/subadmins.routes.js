import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { singleImageUpload } from '../../../middleware/upload.js';
import { validate } from '../../../middleware/validate.js';
import { createSubadmin, deleteSubadmin, getSubadmin, listSubadmins, resetSubadminPassword, updateSubadmin, } from './subadmins.controller.js';
import { resetSubadminPasswordSchema } from './subadmins.validator.js';
const router = Router();
router.get('/', requirePermission('subadmins', 'view'), listSubadmins);
router.get('/:id', requirePermission('subadmins', 'view'), getSubadmin);
router.post('/', requirePermission('subadmins', 'create'), ...singleImageUpload('profileImage'), createSubadmin);
router.patch('/:id', requirePermission('subadmins', 'edit'), ...singleImageUpload('profileImage'), updateSubadmin);
router.patch('/:id/password', requirePermission('subadmins', 'edit'), validate(resetSubadminPasswordSchema), resetSubadminPassword);
router.delete('/:id', requirePermission('subadmins', 'delete'), deleteSubadmin);
export default router;
//# sourceMappingURL=subadmins.routes.js.map