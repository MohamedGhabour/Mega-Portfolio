import { Request, Response, NextFunction } from 'express'
import { authService } from './auth.service'
import { adminLoginSchema, refreshTokenSchema, mfaVerifySchema, changePasswordSchema } from './auth.dto'

export const authController = {
  async adminLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = adminLoginSchema.parse(req.body)
      const result = await authService.adminLogin(dto)

      if ('requiresMfa' in result) {
        res.status(200).json({ data: { requiresMfa: true } })
        return
      }

      res.json({ data: result })
    } catch (err) {
      next(err)
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = refreshTokenSchema.parse(req.body)
      const tokens = await authService.refreshTokens(refreshToken)
      res.json({ data: tokens })
    } catch (err) {
      next(err)
    }
  },

  async setupMfa(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.sub
      const result = await authService.setupMfa(userId)
      res.json({ data: result })
    } catch (err) {
      next(err)
    }
  },

  async confirmMfa(req: Request, res: Response, next: NextFunction) {
    try {
      const { totpCode } = mfaVerifySchema.parse(req.body)
      await authService.confirmMfa(req.user!.sub, totpCode)
      res.json({ data: { message: 'MFA enabled successfully' } })
    } catch (err) {
      next(err)
    }
  },

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const dto = changePasswordSchema.parse(req.body)
      await authService.changePassword(req.user!.sub, dto)
      res.json({ data: { message: 'Password changed successfully' } })
    } catch (err) {
      next(err)
    }
  },
}
