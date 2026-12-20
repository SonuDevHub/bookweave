import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { getAdminOrder, listAdminOrders, markAdminOrderPaid, } from './adminOrders.controller.js';
import { markOrderPaidSchema } from './adminOrders.validator.js';
const router = Router();
router.get('/', requirePermission('orders', 'view'), listAdminOrders);
router.get('/:id', requirePermission('orders', 'view'), getAdminOrder);
router.patch('/:id/mark-paid', requirePermission('orders', 'approve'), validate(markOrderPaidSchema), markAdminOrderPaid);
export default router;
//# sourceMappingURL=adminOrders.routes.js.map