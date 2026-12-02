import { Router } from 'express'
import { authController } from './auth.controller'
import { rateLimiter } from '../../shared/middleware/rate-limiter'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'

export const authRouter: ReturnType<typeof Router> = Router()

// Admin auth
authRouter.post('/admin/login', rateLimiter.auth, authController.adminLogin)
authRouter.post('/admin/mfa', rateLimiter.auth, authController.adminMfa)
authRouter.post('/admin/refresh', authController.adminRefresh)
authRouter.post('/admin/logout', requireAuth, authController.adminLogout)

// Admin MFA enrollment
authRouter.post('/admin/mfa/enroll', requireAuth, requireRole(['super_admin', 'editor']), authController.mfaEnroll)
authRouter.post('/admin/mfa/verify-enrollment', requireAuth, requireRole(['super_admin', 'editor']), authController.mfaVerifyEnrollment)

// Admin password management
authRouter.post('/admin/change-password', requireAuth, requireRole(['super_admin', 'editor']), authController.changePassword)
authRouter.post('/admin/password-reset/request', rateLimiter.auth, authController.passwordResetRequest)
authRouter.post('/admin/password-reset/confirm', authController.passwordResetConfirm)

// Visitor / Google auth
authRouter.post('/google', authController.googleAuth)
authRouter.post('/visitor/refresh', authController.visitorRefresh)
authRouter.post('/visitor/logout', requireAuth, authController.visitorLogout)
