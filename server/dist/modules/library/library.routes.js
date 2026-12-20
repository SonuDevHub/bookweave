import { Router } from 'express';
import { requireUser } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { addToWishlist, listLibrary, listWishlist, mergeWishlist, removeFromLibrary, removeFromWishlist, updateLibraryShelf, } from './library.controller.js';
import { mergeWishlistSchema, updateShelfSchema } from './library.validator.js';
const router = Router();
router.get('/wishlist', requireUser, listWishlist);
router.post('/wishlist/merge', requireUser, validate(mergeWishlistSchema), mergeWishlist);
router.post('/wishlist/:bookId', requireUser, addToWishlist);
router.delete('/wishlist/:bookId', requireUser, removeFromWishlist);
router.get('/library', requireUser, listLibrary);
router.put('/library/:bookId/shelf', requireUser, validate(updateShelfSchema), updateLibraryShelf);
router.delete('/library/:bookId', requireUser, removeFromLibrary);
export default router;
//# sourceMappingURL=library.routes.js.map