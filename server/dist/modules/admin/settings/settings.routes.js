import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { getSettings, updateSettings } from './settings.controller.js';
import { updateSettingsSchema } from './settings.validator.js';
const router = Router();
router.get('/', requirePermission('settings', 'view'), getSettings);
router.patch('/', requirePermission('settings', 'edit'), validate(updateSettingsSchema), updateSettings);
export default router;
//# sourceMappingURL=settings.routes.js.map