import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { createAdminPayout, deleteAdminPayout, getPayoutAuthorOptions, listAdminPayouts, updateAdminPayout, } from './adminPayouts.controller.js';
import { createPayoutSchema, updatePayoutSchema } from './adminPayouts.validator.js';
const router = Router();
router.get('/', requirePermission('payouts', 'view'), listAdminPayouts);
router.get('/author-options', requirePermission('payouts', 'view'), getPayoutAuthorOptions);
router.post('/', requirePermission('payouts', 'create'), validate(createPayoutSchema), createAdminPayout);
router.patch('/:id', requirePermission('payouts', 'edit'), validate(updatePayoutSchema), updateAdminPayout);
router.delete('/:id', requirePermission('payouts', 'delete'), deleteAdminPayout);
export default router;
//# sourceMappingURL=adminPayouts.routes.js.map