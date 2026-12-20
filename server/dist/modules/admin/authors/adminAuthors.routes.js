import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { singleImageUpload } from '../../../middleware/upload.js';
import { createAdminAuthor, deleteAdminAuthor, getAdminAuthor, listAdminAuthors, updateAdminAuthor, } from './adminAuthors.controller.js';
const router = Router();
router.get('/', requirePermission('authors', 'view'), listAdminAuthors);
router.get('/:id', requirePermission('authors', 'view'), getAdminAuthor);
router.post('/', requirePermission('authors', 'create'), ...singleImageUpload('profileImage'), createAdminAuthor);
router.patch('/:id', requirePermission('authors', 'edit'), ...singleImageUpload('profileImage'), updateAdminAuthor);
router.delete('/:id', requirePermission('authors', 'delete'), deleteAdminAuthor);
export default router;
//# sourceMappingURL=adminAuthors.routes.js.map