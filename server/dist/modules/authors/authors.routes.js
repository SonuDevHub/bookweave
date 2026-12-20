import { Router } from 'express';
import { getPublicAuthor, listPublicAuthors } from './authors.controller.js';
const router = Router();
router.get('/', listPublicAuthors);
router.get('/:slug', getPublicAuthor);
export default router;
//# sourceMappingURL=authors.routes.js.map