import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'
import { config } from '../../config'
import { UserModel } from '../users/users.model'
import { UnauthorizedError, ForbiddenError } from '../../shared/errors/app-error'
import type { AdminLoginDTO, ChangePasswordDTO } from './auth.dto'
import type { TokenPair, MfaSetupResult } from './auth.types'
import type { JwtPayload } from '../../shared/middleware/require-auth'

function issueTokenPair(userId: string, role: JwtPayload['role']): TokenPair {
  const accessToken = jwt.sign({ sub: userId, role }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN,
  } as jwt.SignOptions)

  const refreshToken = jwt.sign({ sub: userId, role }, config.JWT_REFRESH_SECRET, {
    expiresIn: config.JWT_REFRESH_EXPIRES_IN,
  } as jwt.SignOptions)

  const decoded = jwt.decode(accessToken) as JwtPayload
  const expiresIn = decoded.exp - decoded.iat

  return { accessToken, refreshToken, expiresIn }
}

export const authService = {
  async adminLogin(dto: AdminLoginDTO): Promise<TokenPair | { requiresMfa: true }> {
    const user = await UserModel.findOne({ email: dto.email, role: 'super_admin' })
      .select('+passwordHash +mfaSecret +mfaBackupCodes')

    if (!user?.passwordHash) {
      throw new UnauthorizedError('Invalid credentials')
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash)
    if (!passwordValid) {
      throw new UnauthorizedError('Invalid credentials')
    }

    if (user.mfaEnabled) {
      if (!dto.totpCode) {
        return { requiresMfa: true }
      }
      const totp = new OTPAuth.TOTP({
        secret: OTPAuth.Secret.fromBase32(user.mfaSecret!),
        digits: 6,
        period: 30,
      })
      const delta = totp.validate({ token: dto.totpCode, window: 1 })
      if (delta === null) {
        const backupIndex = user.mfaBackupCodes.indexOf(dto.totpCode)
        if (backupIndex === -1) {
          throw new UnauthorizedError('Invalid MFA code')
        }
        user.mfaBackupCodes.splice(backupIndex, 1)
        await user.save()
      }
    }

    return issueTokenPair(user._id.toString(), 'super_admin')
  },

  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    let payload: JwtPayload
    try {
      payload = jwt.verify(refreshToken, config.JWT_REFRESH_SECRET) as JwtPayload
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token')
    }

    const user = await UserModel.findById(payload.sub)
    if (!user) {
      throw new UnauthorizedError('User not found')
    }

    return issueTokenPair(user._id.toString(), user.role as JwtPayload['role'])
  },

  async setupMfa(userId: string): Promise<MfaSetupResult> {
    const user = await UserModel.findById(userId)
    if (!user) throw new UnauthorizedError()
    if (user.mfaEnabled) throw new ForbiddenError('MFA is already enabled')

    const secret = new OTPAuth.Secret({ size: 20 })
    const totp = new OTPAuth.TOTP({
      issuer: 'Mohamed Ghabour Portfolio',
      label: user.email,
      secret,
      digits: 6,
      period: 30,
    })

    const backupCodes = Array.from({ length: 10 }, () =>
      Math.random().toString(36).slice(2, 8).toUpperCase()
    )

    await UserModel.findByIdAndUpdate(userId, {
      mfaSecret: secret.base32,
      mfaBackupCodes: backupCodes,
    })

    const qrCodeUrl = await QRCode.toDataURL(totp.toString())

    return { secret: secret.base32, qrCodeUrl, backupCodes }
  },

  async confirmMfa(userId: string, totpCode: string): Promise<void> {
    const user = await UserModel.findById(userId).select('+mfaSecret')
    if (!user?.mfaSecret) throw new ForbiddenError('MFA setup not initiated')

    const totp = new OTPAuth.TOTP({
      secret: OTPAuth.Secret.fromBase32(user.mfaSecret),
      digits: 6,
      period: 30,
    })

    const delta = totp.validate({ token: totpCode, window: 1 })
    if (delta === null) throw new UnauthorizedError('Invalid TOTP code')

    await UserModel.findByIdAndUpdate(userId, { mfaEnabled: true })
  },

  async changePassword(userId: string, dto: ChangePasswordDTO): Promise<void> {
    const user = await UserModel.findById(userId).select('+passwordHash')
    if (!user?.passwordHash) throw new ForbiddenError()

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash)
    if (!valid) throw new UnauthorizedError('Current password is incorrect')

    const newHash = await bcrypt.hash(dto.newPassword, 12)
    await UserModel.findByIdAndUpdate(userId, { passwordHash: newHash })
  },
}
