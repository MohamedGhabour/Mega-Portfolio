import { describe, it, expect, vi, beforeEach } from 'vitest'
import { UnauthorizedError } from '../../shared/errors/app-error'

vi.mock('../users/users.model', () => ({
  UserModel: {
    findOne: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
  },
}))

vi.mock('bcryptjs', () => ({
  default: { compare: vi.fn(), hash: vi.fn() },
}))

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn().mockReturnValue('mock-token'),
    verify: vi.fn(),
    decode: vi.fn().mockReturnValue({ iat: 0, exp: 900 }),
  },
}))

import { UserModel } from '../users/users.model'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { authService } from './auth.service'

describe('authService.adminLogin', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('throws UnauthorizedError when user not found', async () => {
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    } as unknown as ReturnType<typeof UserModel.findOne>)

    await expect(
      authService.adminLogin({ email: 'x@x.com', password: 'pass' })
    ).rejects.toThrow(UnauthorizedError)
  })

  it('throws UnauthorizedError on wrong password', async () => {
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue({ passwordHash: 'hash', mfaEnabled: false }),
    } as unknown as ReturnType<typeof UserModel.findOne>)
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never)

    await expect(
      authService.adminLogin({ email: 'admin@x.com', password: 'wrong' })
    ).rejects.toThrow(UnauthorizedError)
  })

  it('returns requiresMfa when MFA enabled but no code provided', async () => {
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: { toString: () => 'user-id' },
        passwordHash: 'hash',
        mfaEnabled: true,
        mfaSecret: 'SECRET',
        mfaBackupCodes: [],
      }),
    } as unknown as ReturnType<typeof UserModel.findOne>)
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)

    const result = await authService.adminLogin({ email: 'admin@x.com', password: 'correct' })
    expect(result).toEqual({ requiresMfa: true })
  })

  it('returns token pair on successful login without MFA', async () => {
    vi.mocked(UserModel.findOne).mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: { toString: () => 'user-id' },
        passwordHash: 'hash',
        mfaEnabled: false,
      }),
    } as unknown as ReturnType<typeof UserModel.findOne>)
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never)
    vi.mocked(jwt.sign).mockReturnValue('mock-token' as unknown as never)
    vi.mocked(jwt.decode).mockReturnValue({ iat: 0, exp: 900 } as unknown as never)

    const result = await authService.adminLogin({ email: 'admin@x.com', password: 'correct' })
    expect(result).toMatchObject({ accessToken: 'mock-token', refreshToken: 'mock-token' })
  })
})

describe('authService.refreshTokens', () => {
  it('throws UnauthorizedError on invalid refresh token', async () => {
    vi.mocked(jwt.verify).mockImplementation(() => { throw new Error('expired') })
    await expect(authService.refreshTokens('bad-token')).rejects.toThrow(UnauthorizedError)
  })
})
