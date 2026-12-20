import { Router } from 'express'
import { requireAuthor, requireUser } from '../../middleware/auth.js'
import { bookMediaUpload } from '../../middleware/upload.js'
import { validate } from '../../middleware/validate.js'
import {
  activateAuthorStudio,
  createAuthorBook,
  deleteAuthorDraftBook,
  exportAuthorRevenueCsv,
  getAuthorProfile,
  getAuthorRevenueSummary,
  listAuthorBooks,
  listAuthorPayouts,
  listAuthorRevenueEntries,
  submitAuthorBook,
  updateAuthorBook,
  updateAuthorProfile,
} from './author.controller.js'
import { activateAuthorSchema, authorProfileUpdateSchema } from './author.validator.js'

const router = Router()

router.post('/activate', requireUser, validate(activateAuthorSchema), activateAuthorStudio)
router.get('/profile', requireUser, requireAuthor, getAuthorProfile)
router.patch('/profile', requireUser, requireAuthor, validate(authorProfileUpdateSchema), updateAuthorProfile)

router.get('/books', requireUser, requireAuthor, listAuthorBooks)
router.post('/books', requireUser, requireAuthor, ...bookMediaUpload(), createAuthorBook)
router.patch('/books/:id', requireUser, requireAuthor, ...bookMediaUpload(), updateAuthorBook)
router.post('/books/:id/submit', requireUser, requireAuthor, submitAuthorBook)
router.delete('/books/:id', requireUser, requireAuthor, deleteAuthorDraftBook)

router.get('/revenue/summary', requireUser, requireAuthor, getAuthorRevenueSummary)
router.get('/revenue/entries', requireUser, requireAuthor, listAuthorRevenueEntries)
router.get('/revenue/export', requireUser, requireAuthor, exportAuthorRevenueCsv)
router.get('/payouts', requireUser, requireAuthor, listAuthorPayouts)

export default router
