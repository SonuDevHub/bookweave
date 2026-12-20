import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { createAdminRevenue, deleteAdminRevenue, exportAdminRevenueCsv, getAdminRevenue, getRevenueAuthorOptions, listAdminRevenue, updateAdminRevenue, } from './adminRevenue.controller.js';
import { revenueInputSchema, revenueUpdateSchema } from './adminRevenue.validator.js';
const router = Router();
router.get('/', requirePermission('revenue', 'view'), listAdminRevenue);
router.get('/author-options', requirePermission('revenue', 'view'), getRevenueAuthorOptions);
router.get('/export', requirePermission('revenue', 'export'), exportAdminRevenueCsv);
router.get('/:id', requirePermission('revenue', 'view'), getAdminRevenue);
router.post('/', requirePermission('revenue', 'create'), validate(revenueInputSchema), createAdminRevenue);
router.patch('/:id', requirePermission('revenue', 'edit'), validate(revenueUpdateSchema), updateAdminRevenue);
router.delete('/:id', requirePermission('revenue', 'delete'), deleteAdminRevenue);
export default router;
//# sourceMappingURL=adminRevenue.routes.js.map