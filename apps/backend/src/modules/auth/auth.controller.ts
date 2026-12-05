import { Request, Response, NextFunction } from 'express'
import { authService } from './auth.service'
import { auditService } from '../audit/audit.service'
import {
  adminLoginSchema,
  adminMfaSchema,
  changePasswordSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
  mfaEnrollVerifySchema,
  googleAuthSchema,
} from './auth.dto'

const ADMIN_REFRESH_COOKIE = 'adminRefreshToken'
const VISITOR_REFRESH_COOKIE = 'visitorRefreshToken'

function setRefreshCookie(res: Response, name: string, token: string, path: string): void {
  res.cookie(name, token, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path,
  })
}

function clearRefreshCookie(res: Response, name: string, path: string): void {
  res.clearCookie(name, {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    path,
  })
}

export const authController = {
  async adminLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = adminLoginSchema.parse(req.body)
      const result = await authService.adminLoginStep1(dto)
      res.json({ data: result })
    } catch (err) { next(err) }
  },

  async adminMfa(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      console.log('[adminMfa] body keys:', Object.keys(req.body ?? {}), '| code length:', String(req.body?.code ?? req.body?.totpCode ?? '').length)
      const dto = adminMfaSchema.parse(req.body)
      const result = await authService.adminLoginStep2(dto)
      setRefreshCookie(res, ADMIN_REFRESH_COOKIE, result.refreshToken, '/api/v1/auth/admin')
      void auditService.log({ actorId: result.user.id, actorEmail: result.user.email, action: 'admin_login', resource: 'auth' })
      res.json({ data: { accessToken: result.accessToken, user: result.user } })
    } catch (err) { next(err) }
  },

  async adminRefresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies[ADMIN_REFRESH_COOKIE] as string | undefined
      if (!rawToken) {
        res.status(401).json({ error: { code: 'MISSING_REFRESH_TOKEN', message: 'No refresh token' } })
        return
      }
      const result = await authService.adminRefresh(rawToken)
      setRefreshCookie(res, ADMIN_REFRESH_COOKIE, result.newRefreshToken, '/api/v1/auth/admin')
      res.json({ data: { accessToken: result.accessToken, user: result.user } })
    } catch (err) { next(err) }
  },

  async adminLogout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies[ADMIN_REFRESH_COOKIE] as string | undefined
      await authService.adminLogout(rawToken)
      clearRefreshCookie(res, ADMIN_REFRESH_COOKIE, '/api/v1/auth/admin')
      if (req.user) {
        void auditService.log({ actorId: req.user.sub, actorEmail: req.user.email, action: 'admin_logout', resource: 'auth' })
      }
      res.json({ data: { message: 'Logged out' } })
    } catch (err) { next(err) }
  },

  async mfaEnroll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.sub
      const result = await authService.mfaEnroll(userId)
      res.json({ data: result })
    } catch (err) { next(err) }
  },

  async mfaVerifyEnrollment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { code } = mfaEnrollVerifySchema.parse(req.body)
      const result = await authService.mfaVerifyEnrollment(req.user!.sub, code)
      res.json({ data: result })
    } catch (err) { next(err) }
  },

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = changePasswordSchema.parse(req.body)
      await authService.changePassword(req.user!.sub, dto)
      res.json({ data: { message: 'Password updated' } })
    } catch (err) { next(err) }
  },

  async passwordResetRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = passwordResetRequestSchema.parse(req.body)
      await authService.passwordResetRequest(dto)
      res.json({ data: { message: 'If this email exists, a reset link was sent.' } })
    } catch (err) { next(err) }
  },

  async passwordResetConfirm(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = passwordResetConfirmSchema.parse(req.body)
      await authService.passwordResetConfirm(dto)
      res.json({ data: { message: 'Password updated. Please log in again.' } })
    } catch (err) { next(err) }
  },

  async googleAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = googleAuthSchema.parse(req.body)
      const result = await authService.googleAuth(dto)
      setRefreshCookie(res, VISITOR_REFRESH_COOKIE, result.refreshToken, '/api/v1/auth/visitor')
      res.json({ data: { accessToken: result.accessToken, user: result.user } })
    } catch (err) { next(err) }
  },

  async visitorRefresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies[VISITOR_REFRESH_COOKIE] as string | undefined
      if (!rawToken) {
        res.status(401).json({ error: { code: 'MISSING_REFRESH_TOKEN', message: 'No refresh token' } })
        return
      }
      const result = await authService.visitorRefresh(rawToken)
      setRefreshCookie(res, VISITOR_REFRESH_COOKIE, result.newRefreshToken, '/api/v1/auth/visitor')
      res.json({ data: { accessToken: result.accessToken, user: result.user } })
    } catch (err) { next(err) }
  },

  async visitorLogout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawToken = req.cookies[VISITOR_REFRESH_COOKIE] as string | undefined
      if (rawToken) await authService.adminLogout(rawToken)
      clearRefreshCookie(res, VISITOR_REFRESH_COOKIE, '/api/v1/auth/visitor')
      res.json({ data: { message: 'Logged out' } })
    } catch (err) { next(err) }
  },
}
