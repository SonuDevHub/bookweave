import { Router } from 'express';
import { requirePermission } from '../../../middleware/adminAuth.js';
import { validate } from '../../../middleware/validate.js';
import { createRole, deleteRole, getRole, listRoleModules, listRoles, updateRole, } from './roles.controller.js';
import { createRoleSchema, updateRoleSchema } from './roles.validator.js';
const router = Router();
// Mount /modules before /:id to prevent route shadowing
router.get('/modules', requirePermission('roles', 'view'), listRoleModules);
router.get('/', requirePermission('roles', 'view'), listRoles);
router.get('/:id', requirePermission('roles', 'view'), getRole);
router.post('/', requirePermission('roles', 'create'), validate(createRoleSchema), createRole);
router.patch('/:id', requirePermission('roles', 'edit'), validate(updateRoleSchema), updateRole);
router.delete('/:id', requirePermission('roles', 'delete'), deleteRole);
export default router;
//# sourceMappingURL=roles.routes.js.map