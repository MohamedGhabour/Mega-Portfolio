import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import * as OTPAuth from 'otpauth'
import QRCode from 'qrcode'
import { OAuth2Client } from 'google-auth-library'
import { config } from '../../config'
import { encryptMfaSecret, decryptMfaSecret } from '../../shared/utils/mfa-crypto'
import { UserModel } from '../users/users.model'
import { RefreshTokenModel, hashToken } from './refresh-token.model'
import { sendEmail } from '../../shared/email/email.service'
import { passwordResetTemplate } from '../../shared/email/templates/password-reset'
import {
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} from '../../shared/errors/app-error'
import type {
  AdminLoginDTO,
  AdminMfaDTO,
  ChangePasswordDTO,
  PasswordResetRequestDTO,
  PasswordResetConfirmDTO,
  GoogleAuthDTO,
} from './auth.dto'
import type { TokenPair, AdminLoginContext, MfaSetupResult, MfaEnrollResult, AuthUser, VisitorAuthResult } from './auth.types'
import type { JwtPayload } from '../../shared/middleware/require-auth'

const LOCKOUT_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 15 * 60 * 1000
const INACTIVITY_TIMEOUT_MS = 8 * 60 * 60 * 1000

function parseDurationMs(duration: string): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(duration)
  if (!match) throw new Error(`Invalid duration string: "${duration}". Expected format: <number><s|m|h|d>`)
  const value = parseInt(match[1]!, 10)
  const unit = match[2] as 's' | 'm' | 'h' | 'd'
  const multipliers = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }
  return value * multipliers[unit]
}

function issueAccessToken(userId: string, email: string, role: string): string {
  return jwt.sign(
    { sub: userId, email, role, type: role === 'visitor' ? 'visitor_access' : 'admin_access' },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN } as jwt.SignOptions
  )
}

async function issueRefreshToken(userId: string, role: string): Promise<string> {
  const token = crypto.randomBytes(40).toString('hex')
  const refreshTtlMs = parseDurationMs(config.JWT_REFRESH_EXPIRES_IN)
  const expiresAt = new Date(Date.now() + refreshTtlMs)
  await RefreshTokenModel.create({
    tokenHash: hashToken(token),
    userId,
    role,
    expiresAt,
    lastUsedAt: new Date(),
  })
  return token
}

export const authService = {
  // ─── Admin: Step 1 ───────────────────────────────────────────────────────────
  async adminLoginStep1(dto: AdminLoginDTO): Promise<AdminLoginContext> {
    const user = await UserModel.findOne({ email: dto.email, role: { $in: ['super_admin', 'editor'] } })
      .select('+passwordHash')

    // Always do bcrypt compare to prevent timing attacks
    const fakeHash = '$2a$12$invalidhashfortimingnormalization00000000000000000000'
    const passwordToVerify = user?.passwordHash ?? fakeHash

    // Check lockout before verifying
    if (user?.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedError('Account temporarily locked. Try again later.')
    }

    const passwordValid = await bcrypt.compare(dto.password, passwordToVerify)

    if (!user || !passwordValid) {
      if (user) {
        const newAttempts = (user.loginAttempts ?? 0) + 1
        const update: Record<string, unknown> = { loginAttempts: newAttempts }
        if (newAttempts >= LOCKOUT_ATTEMPTS) {
          update['lockedUntil'] = new Date(Date.now() + LOCKOUT_DURATION_MS)
        }
        await UserModel.updateOne({ _id: user._id }, { $set: update })
      }
      throw new UnauthorizedError('Invalid email or password')
    }

    // Reset lockout on successful password
    await UserModel.updateOne({ _id: user._id }, { $set: { loginAttempts: 0, lockedUntil: null } })

    // Issue 5-minute temp token
    const tempToken = jwt.sign(
      { sub: user._id.toString(), email: user.email, role: user.role, type: 'admin_temp' },
      config.JWT_SECRET,
      { expiresIn: '5m' } as jwt.SignOptions
    )

    return { status: 'mfa_required', tempToken, mfaEnrolled: user.mfaEnrolled ?? false }
  },

  // ─── Admin: Step 2 (MFA verify) ──────────────────────────────────────────────
  async adminLoginStep2(dto: AdminMfaDTO): Promise<{ accessToken: string; refreshToken: string; user: AuthUser }> {
    let payload: JwtPayload & { type?: string }
    try {
      payload = jwt.verify(dto.tempToken, config.JWT_SECRET) as JwtPayload & { type?: string }
    } catch {
      throw new UnauthorizedError('Invalid or expired temp token')
    }

    if (payload['type'] !== 'admin_temp') {
      throw new UnauthorizedError('Invalid token type')
    }

    const user = await UserModel.findById(payload.sub).select('+mfaSecret +mfaBackupCodes')
    if (!user) throw new UnauthorizedError('User not found')

    if (!user.mfaEnrolled && !user.mfaEnabled) {
      // Allow first login without MFA if not yet enrolled (for initial setup)
    } else {
      if (!user.mfaSecret) throw new ForbiddenError('MFA not configured')

      const plaintextSecret = decryptMfaSecret(user.mfaSecret, config.MFA_ENCRYPTION_KEY)
      const totp = new OTPAuth.TOTP({
        secret: OTPAuth.Secret.fromBase32(plaintextSecret),
        digits: 6,
        period: 30,
      })
      const delta = totp.validate({ token: dto.code, window: 1 })

      if (delta === null) {
        // Try backup codes — support both bcrypt-hashed and legacy plaintext
        let matchedIdx = -1
        for (let i = 0; i < user.mfaBackupCodes.length; i++) {
          const stored = user.mfaBackupCodes[i]
          if (!stored) continue
          const isBcrypt = stored.startsWith('$2')
          const matches = isBcrypt
            ? await bcrypt.compare(dto.code, stored)
            : stored === dto.code
          if (matches) { matchedIdx = i; break }
        }
        if (matchedIdx === -1) throw new UnauthorizedError('Invalid MFA code')
        user.mfaBackupCodes.splice(matchedIdx, 1)
        await user.save()
      }
    }

    const accessToken = issueAccessToken(user._id.toString(), user.email, user.role)
    const refreshToken = await issueRefreshToken(user._id.toString(), user.role)

    await UserModel.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } })

    return {
      accessToken,
      refreshToken,
      user: { id: user._id.toString(), email: user.email, name: user.name, role: user.role as AuthUser['role'] },
    }
  },

  // ─── Admin: Refresh ───────────────────────────────────────────────────────────
  async adminRefresh(rawToken: string): Promise<{ accessToken: string; newRefreshToken: string; user: AuthUser }> {
    const tokenRecord = await RefreshTokenModel.findOne({
      tokenHash: hashToken(rawToken),
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    })

    if (!tokenRecord) throw new UnauthorizedError('Invalid or expired refresh token')

    // Check inactivity
    if (Date.now() - tokenRecord.lastUsedAt.getTime() > INACTIVITY_TIMEOUT_MS) {
      await RefreshTokenModel.updateOne({ _id: tokenRecord._id }, { $set: { revokedAt: new Date() } })
      throw new UnauthorizedError('Session expired due to inactivity')
    }

    const user = await UserModel.findById(tokenRecord.userId)
    if (!user) throw new UnauthorizedError('User not found')

    // Rotate: revoke old, issue new
    await RefreshTokenModel.updateOne({ _id: tokenRecord._id }, { $set: { revokedAt: new Date() } })
    const newRefreshToken = await issueRefreshToken(user._id.toString(), user.role)
    const accessToken = issueAccessToken(user._id.toString(), user.email, user.role)

    await RefreshTokenModel.updateOne(
      { tokenHash: hashToken(newRefreshToken) },
      { $set: { lastUsedAt: new Date() } }
    )

    return {
      accessToken,
      newRefreshToken,
      user: { id: user._id.toString(), email: user.email, name: user.name, role: user.role as AuthUser['role'] },
    }
  },

  // ─── Admin: Logout ────────────────────────────────────────────────────────────
  async adminLogout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return
    await RefreshTokenModel.updateOne(
      { tokenHash: hashToken(rawToken) },
      { $set: { revokedAt: new Date() } }
    )
  },

  // ─── MFA Enroll ───────────────────────────────────────────────────────────────
  async mfaEnroll(userId: string): Promise<MfaSetupResult> {
    const user = await UserModel.findById(userId)
    if (!user) throw new UnauthorizedError('User not found')

    const secret = new OTPAuth.Secret({ size: 20 })
    const totp = new OTPAuth.TOTP({
      issuer: 'MegaPortfolio',
      label: user.email,
      secret,
      digits: 6,
      period: 30,
    })

    const uri = totp.toString()
    const qrCode = await QRCode.toDataURL(uri)

    // Encrypt and store secret temporarily (not enrolled yet)
    const encryptedSecret = encryptMfaSecret(secret.base32, config.MFA_ENCRYPTION_KEY)
    await UserModel.updateOne({ _id: userId }, { $set: { mfaSecret: encryptedSecret } })

    return { secret: secret.base32, uri, qrCode }
  },

  // ─── MFA Verify Enrollment ───────────────────────────────────────────────────
  async mfaVerifyEnrollment(userId: string, code: string): Promise<MfaEnrollResult> {
    const user = await UserModel.findById(userId).select('+mfaSecret')
    if (!user?.mfaSecret) throw new ForbiddenError('MFA enrollment not initiated')

    const plaintextSecret = decryptMfaSecret(user.mfaSecret, config.MFA_ENCRYPTION_KEY)
    const totp = new OTPAuth.TOTP({
      secret: OTPAuth.Secret.fromBase32(plaintextSecret),
      digits: 6,
      period: 30,
    })

    const delta = totp.validate({ token: code, window: 1 })
    if (delta === null) throw new UnauthorizedError('Invalid TOTP code')

    // Generate 8 backup codes — return plaintext to user, store bcrypt hashes
    const rawCodes = Array.from({ length: 8 }, () =>
      crypto.randomBytes(4).toString('hex').toUpperCase()
    )
    const hashedCodes = await Promise.all(rawCodes.map((c) => bcrypt.hash(c, 10)))

    await UserModel.updateOne({ _id: userId }, {
      $set: { mfaEnrolled: true, mfaEnabled: true, mfaBackupCodes: hashedCodes },
    })

    return { backupCodes: rawCodes }
  },

  // ─── Admin: Change Password ───────────────────────────────────────────────────
  async changePassword(userId: string, dto: ChangePasswordDTO): Promise<void> {
    const user = await UserModel.findById(userId).select('+passwordHash')
    if (!user?.passwordHash) throw new ForbiddenError('No password set')

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash)
    if (!valid) throw new UnauthorizedError('Current password is incorrect')

    const newHash = await bcrypt.hash(dto.newPassword, 12)
    await UserModel.updateOne({ _id: userId }, { $set: { passwordHash: newHash } })
    // Invalidate all refresh tokens
    await RefreshTokenModel.updateMany({ userId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } })
  },

  // ─── Admin: Password Reset Request ───────────────────────────────────────────
  async passwordResetRequest(dto: PasswordResetRequestDTO): Promise<void> {
    const user = await UserModel.findOne({ email: dto.email, role: { $in: ['super_admin', 'editor'] } })
    if (!user) return // Silently succeed to prevent enumeration

    const token = crypto.randomBytes(32).toString('hex')
    const tokenHash = hashToken(token)
    const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    await UserModel.updateOne({ _id: user._id }, {
      $set: { passwordResetToken: tokenHash, passwordResetExpires: expires },
    })

    const resetUrl = `${config.ADMIN_URL}/reset-password?token=${token}`
    await sendEmail({
      to: user.email,
      subject: 'Reset your password',
      html: passwordResetTemplate({ name: user.name, resetUrl, expiresInMinutes: 60 }),
    }).catch((err: unknown) => console.error('[email:password-reset]', err))

    if (config.NODE_ENV === 'development') {
      console.info(`[DEV] Password reset URL: ${resetUrl}`)
    }
  },

  // ─── Admin: Password Reset Confirm ───────────────────────────────────────────
  async passwordResetConfirm(dto: PasswordResetConfirmDTO): Promise<void> {
    const tokenHash = hashToken(dto.token)
    const user = await UserModel.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires')

    if (!user) throw new UnauthorizedError('Invalid or expired reset token')

    const newHash = await bcrypt.hash(dto.newPassword, 12)
    await UserModel.updateOne({ _id: user._id }, {
      $set: { passwordHash: newHash, passwordResetToken: null, passwordResetExpires: null },
    })
    // Invalidate all sessions
    await RefreshTokenModel.updateMany({ userId: user._id, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } })
  },

  // ─── Google Auth (Visitor) ────────────────────────────────────────────────────
  async googleAuth(dto: GoogleAuthDTO): Promise<{ accessToken: string; refreshToken: string; user: AuthUser }> {
    if (!config.GOOGLE_CLIENT_ID) throw new ForbiddenError('Google auth not configured')

    const client = new OAuth2Client(config.GOOGLE_CLIENT_ID)
    const ticket = await client.verifyIdToken({
      idToken: dto.idToken,
      audience: config.GOOGLE_CLIENT_ID,
    })
    const payload = ticket.getPayload()
    if (!payload?.email) throw new UnauthorizedError('Invalid Google token')

    let user = await UserModel.findOne({ googleId: payload.sub })
    if (!user) {
      user = await UserModel.create({
        email: payload.email,
        name: payload.name ?? payload.email,
        image: payload.picture,
        role: 'visitor',
        googleId: payload.sub,
      })
    } else {
      await UserModel.updateOne({ _id: user._id }, {
        $set: { name: payload.name ?? user.name, image: payload.picture ?? user.image },
      })
    }

    const accessToken = issueAccessToken(user._id.toString(), user.email, 'visitor')
    const refreshToken = await issueRefreshToken(user._id.toString(), 'visitor')

    return {
      accessToken,
      refreshToken,
      user: { id: user._id.toString(), email: user.email, name: user.name, role: 'visitor' },
    }
  },

  // ─── Visitor: Refresh ─────────────────────────────────────────────────────────
  async visitorRefresh(rawToken: string): Promise<{ accessToken: string; newRefreshToken: string; user: AuthUser }> {
    const tokenRecord = await RefreshTokenModel.findOne({
      tokenHash: hashToken(rawToken),
      role: 'visitor',
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    })

    if (!tokenRecord) throw new UnauthorizedError('Invalid or expired refresh token')

    const user = await UserModel.findById(tokenRecord.userId)
    if (!user) throw new UnauthorizedError('User not found')

    await RefreshTokenModel.updateOne({ _id: tokenRecord._id }, { $set: { revokedAt: new Date() } })
    const newRefreshToken = await issueRefreshToken(user._id.toString(), 'visitor')
    const accessToken = issueAccessToken(user._id.toString(), user.email, 'visitor')

    await RefreshTokenModel.updateOne({ tokenHash: hashToken(newRefreshToken) }, { $set: { lastUsedAt: new Date() } })

    return {
      accessToken,
      newRefreshToken,
      user: { id: user._id.toString(), email: user.email, name: user.name, role: 'visitor' },
    }
  },
}
