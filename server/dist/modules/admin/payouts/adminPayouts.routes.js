import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { createAdminPayout, listAdminPayouts, updateAdminPayout, } from './adminPayouts.controller.js';
import { createPayoutSchema, updatePayoutSchema } from './adminPayouts.validator.js';
const router = Router();
router.get('/', requirePermission('payouts', 'view'), listAdminPayouts);
router.post('/', requirePermission('payouts', 'create'), validate(createPayoutSchema), createAdminPayout);
router.patch('/:id', requirePermission('payouts', 'approve'), validate(updatePayoutSchema), updateAdminPayout);
export default router;
//# sourceMappingURL=adminPayouts.routes.js.map