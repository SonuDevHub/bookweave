import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { bookMediaUpload } from '../../../middleware/upload.js';
import { validate } from '../../../middleware/validate.js';
import { createAdminBook, deleteAdminBook, getAdminBook, getAuthorOptions, getGenreOptions, listAdminBooks, updateAdminBook, updateAdminBookStatus, } from './adminBooks.controller.js';
import { updateBookStatusSchema } from './adminBooks.validator.js';
const router = Router();
router.get('/', requirePermission('books', 'view'), listAdminBooks);
router.get('/author-options', requirePermission('books', 'view'), getAuthorOptions);
router.get('/genre-options', requirePermission('books', 'view'), getGenreOptions);
router.get('/:id', requirePermission('books', 'view'), getAdminBook);
router.post('/', requirePermission('books', 'create'), ...bookMediaUpload(), createAdminBook);
router.patch('/:id', requirePermission('books', 'edit'), ...bookMediaUpload(), updateAdminBook);
router.patch('/:id/status', requirePermission('books', 'approve'), validate(updateBookStatusSchema), updateAdminBookStatus);
router.delete('/:id', requirePermission('books', 'delete'), deleteAdminBook);
export default router;
//# sourceMappingURL=adminBooks.routes.js.map