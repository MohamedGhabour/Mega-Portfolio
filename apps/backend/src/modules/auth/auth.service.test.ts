import { describe, it, expect, vi, beforeEach } from 'vitest'
import { UnauthorizedError, ForbiddenError } from '../../shared/errors/app-error'

vi.mock('../users/users.model', () => ({
  UserModel: {
    findOne: vi.fn(),
    findById: vi.fn(),
    updateOne: vi.fn(),
  },
}))

vi.mock('./refresh-token.model', () => ({
  RefreshTokenModel: {
    findOne: vi.fn(),
    create: vi.fn(),
    updateOne: vi.fn(),
    updateMany: vi.fn(),
  },
  hashToken: vi.fn((t: string) => `hash:${t}`),
}))

vi.mock('bcryptjs', () => ({
  default: { compare: vi.fn(), hash: vi.fn() },
}))

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn().mockReturnValue('mock-token'),
    verify: vi.fn(),
  },
}))

vi.mock('../../shared/email/email.service', () => ({ sendEmail: vi.fn().mockResolvedValue(undefined) }))
vi.mock('otpauth', () => ({ TOTP: vi.fn(), Secret: { fromBase32: vi.fn() } }))
vi.mock('qrcode', () => ({ default: { toDataURL: vi.fn() } }))
vi.mock('google-auth-library', () => ({ OAuth2Client: vi.fn() }))

import { UserModel } from '../users/users.model'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { authService } from './auth.service'

const mockUser = {
  _id: { toString: () => 'user-id' },
  email: 'admin@example.com',
  name: 'Admin',
  role: 'super_admin',
  passwordHash: '$2a$12$hash',
  mfaEnrolled: false,
  mfaEnabled: false,
  mfaBackupCodes: [],
  loginAttempts: 0,
  lockedUntil: null,
}

describe('authService.adminLoginStep1', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('throws UnauthorizedError when user not found', async () => {
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    } as unknown as ReturnType<typeof UserModel.findOne>)
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never)

    await expect(
      authService.adminLoginStep1({ email: 'x@x.com', password: 'pass' })
    ).rejects.toThrow(UnauthorizedError)
  })

  it('throws UnauthorizedError on wrong password', async () => {
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue({ ...mockUser }),
    } as unknown as ReturnType<typeof UserModel.findOne>)
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never)
    vi.mocked(UserModel.updateOne).mockResolvedValue({ modifiedCount: 1 } as unknown as never)

    await expect(
      authService.adminLoginStep1({ email: 'admin@example.com', password: 'wrong' })
    ).rejects.toThrow(UnauthorizedError)
  })

  it('throws UnauthorizedError when account is locked', async () => {
    const lockedUser = { ...mockUser, lockedUntil: new Date(Date.now() + 999999) }
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue(lockedUser),
    } as unknown as ReturnType<typeof UserModel.findOne>)
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never)

    await expect(
      authService.adminLoginStep1({ email: 'admin@example.com', password: 'any' })
    ).rejects.toThrow(UnauthorizedError)
  })

  it('returns mfa_required status and tempToken on success', async () => {
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue({ ...mockUser }),
    } as unknown as ReturnType<typeof UserModel.findOne>)
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)
    vi.mocked(UserModel.updateOne).mockResolvedValue({ modifiedCount: 1 } as unknown as never)
    vi.mocked(jwt.sign).mockReturnValue('temp-token' as unknown as never)

    const result = await authService.adminLoginStep1({ email: 'admin@example.com', password: 'correct' })
    expect(result).toEqual({ status: 'mfa_required', tempToken: 'temp-token' })
  })
})

describe('authService.adminRefresh', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('throws UnauthorizedError when refresh token not found', async () => {
    const { RefreshTokenModel } = await import('./refresh-token.model')
    vi.mocked(RefreshTokenModel.findOne).mockResolvedValue(null)

    await expect(authService.adminRefresh('bad-token')).rejects.toThrow(UnauthorizedError)
  })
})
