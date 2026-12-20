import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { deleteAdminEnquiry, exportAdminEnquiriesCsv, getAdminEnquiry, listAdminEnquiries, updateAdminEnquiry, } from './adminEnquiries.controller.js';
import { updateEnquirySchema } from './adminEnquiries.validator.js';
const router = Router();
router.get('/', requirePermission('enquiries', 'view'), listAdminEnquiries);
router.get('/export', requirePermission('enquiries', 'export'), exportAdminEnquiriesCsv);
router.get('/:id', requirePermission('enquiries', 'view'), getAdminEnquiry);
router.patch('/:id', requirePermission('enquiries', 'edit'), validate(updateEnquirySchema), updateAdminEnquiry);
router.delete('/:id', requirePermission('enquiries', 'delete'), deleteAdminEnquiry);
export default router;
//# sourceMappingURL=adminEnquiries.routes.js.map