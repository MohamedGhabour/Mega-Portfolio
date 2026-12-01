import { Router } from 'express'
import { authController } from './auth.controller'
import { rateLimiter } from '../../shared/middleware/rate-limiter'
import { requireAuth, requireRole } from '../../shared/middleware/require-auth'

export const authRouter: ReturnType<typeof Router> = Router()

authRouter.post('/admin/login', rateLimiter.auth, authController.adminLogin)
authRouter.post('/refresh', authController.refresh)

authRouter.post('/admin/mfa/setup', requireAuth, requireRole(['super_admin']), authController.setupMfa)
authRouter.post('/admin/mfa/confirm', requireAuth, requireRole(['super_admin']), authController.confirmMfa)
authRouter.post('/admin/change-password', requireAuth, requireRole(['super_admin']), authController.changePassword)
