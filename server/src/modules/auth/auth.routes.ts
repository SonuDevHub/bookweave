import { Router } from 'express'
import { requireUser } from '../../middleware/auth.js'
import { authLimiter } from '../../middleware/rateLimit.js'
import { singleImageUpload } from '../../middleware/upload.js'
import { validate } from '../../middleware/validate.js'
import {
  changePassword,
  deleteAvatar,
  forgotPassword,
  getMe,
  loginUser,
  logoutUser,
  registerDisabled,
  resendVerification,
  resetPassword,
  updateMe,
  uploadAvatar,
  verifyEmail,
} from './auth.controller.js'
import {
  changePasswordSchema,
  emailOnlySchema,
  loginSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from './auth.validator.js'

const router = Router()

router.post('/register', authLimiter, registerDisabled)
router.post('/login', authLimiter, validate(loginSchema), loginUser)
router.post('/logout', logoutUser)
router.get('/me', requireUser, getMe)
router.patch('/me', requireUser, validate(updateProfileSchema), updateMe)
router.post('/me/avatar', requireUser, ...singleImageUpload('avatar'), uploadAvatar)
router.delete('/me/avatar', requireUser, deleteAvatar)
router.patch('/me/password', requireUser, validate(changePasswordSchema), changePassword)
router.post('/verify-email', authLimiter, validate(verifyEmailSchema), verifyEmail)
router.post('/resend-verification', authLimiter, validate(emailOnlySchema), resendVerification)
router.post('/forgot-password', authLimiter, validate(emailOnlySchema), forgotPassword)
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword)

export default router
