import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { deleteAdminNewsletter, exportAdminNewsletterCsv, listAdminNewsletter, } from './adminNewsletter.controller.js';
const router = Router();
router.get('/', requirePermission('newsletter', 'view'), listAdminNewsletter);
router.get('/export', requirePermission('newsletter', 'export'), exportAdminNewsletterCsv);
router.delete('/:id', requirePermission('newsletter', 'delete'), deleteAdminNewsletter);
export default router;
//# sourceMappingURL=adminNewsletter.routes.js.map