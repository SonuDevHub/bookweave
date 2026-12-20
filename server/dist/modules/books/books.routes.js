import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { getPublicBook, listPublicBooks, listPublicGenres, trackPhysicalClick, } from './books.controller.js';
import { listBooksQuerySchema, physicalClickSchema } from './books.validator.js';
const router = Router();
router.get('/genres', listPublicGenres);
router.get('/', validate(listBooksQuerySchema, 'query'), listPublicBooks);
router.get('/:slug', getPublicBook);
router.post('/:slug/physical-click', validate(physicalClickSchema), trackPhysicalClick);
export default router;
//# sourceMappingURL=books.routes.js.map