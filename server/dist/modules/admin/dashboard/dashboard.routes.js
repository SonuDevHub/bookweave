import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { getDashboardSummary } from './dashboard.controller.js';
const router = Router();
router.get('/summary', requirePermission('dashboard', 'view'), getDashboardSummary);
export default router;
//# sourceMappingURL=dashboard.routes.js.map