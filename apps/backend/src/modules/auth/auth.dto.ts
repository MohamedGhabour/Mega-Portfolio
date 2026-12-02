import { z } from 'zod'

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export const adminMfaSchema = z.object({
  tempToken: z.string().min(1),
  code: z.string().length(6),
})

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
})

export const mfaVerifySchema = z.object({
  code: z.string().min(6).max(6),
})

export const mfaEnrollVerifySchema = z.object({
  code: z.string().length(6),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
})

export const passwordResetRequestSchema = z.object({
  email: z.string().email(),
})

export const passwordResetConfirmSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
})

export const googleAuthSchema = z.object({
  idToken: z.string().min(1),
})

export type AdminLoginDTO = z.infer<typeof adminLoginSchema>
export type AdminMfaDTO = z.infer<typeof adminMfaSchema>
export type ChangePasswordDTO = z.infer<typeof changePasswordSchema>
export type PasswordResetRequestDTO = z.infer<typeof passwordResetRequestSchema>
export type PasswordResetConfirmDTO = z.infer<typeof passwordResetConfirmSchema>
export type GoogleAuthDTO = z.infer<typeof googleAuthSchema>
