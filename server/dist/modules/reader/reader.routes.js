import { Router } from 'express';
import { optionalUser, requireUser } from '../../middleware/auth.js';
import { readerLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { addBookmark, deleteBookmark, getReaderMeta, saveReadingProgress, streamFullBook, streamSampleBook, } from './reader.controller.js';
import { bookmarkSchema, progressSchema } from './reader.validator.js';
const router = Router();
router.get('/:bookIdOrSlug/meta', optionalUser, getReaderMeta);
router.get('/:bookId/stream', readerLimiter, optionalUser, streamFullBook);
router.get('/:bookId/sample', readerLimiter, streamSampleBook);
router.put('/:bookId/progress', requireUser, validate(progressSchema), saveReadingProgress);
router.post('/:bookId/bookmarks', requireUser, validate(bookmarkSchema), addBookmark);
router.delete('/:bookId/bookmarks/:bmId', requireUser, deleteBookmark);
export default router;
//# sourceMappingURL=reader.routes.js.map