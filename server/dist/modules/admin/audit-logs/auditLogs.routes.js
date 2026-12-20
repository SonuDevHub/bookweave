import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { listAuditLogs } from './auditLogs.controller.js';
const router = Router();
router.get('/', requirePermission('audit_logs', 'view'), listAuditLogs);
export default router;
//# sourceMappingURL=auditLogs.routes.js.map