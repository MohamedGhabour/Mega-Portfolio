import { z } from 'zod'

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().length(6).optional(),
})

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
})

export const mfaVerifySchema = z.object({
  totpCode: z.string().length(6),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(12),
    confirmPassword: z.string().min(1),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type AdminLoginDTO = z.infer<typeof adminLoginSchema>
export type RefreshTokenDTO = z.infer<typeof refreshTokenSchema>
export type ChangePasswordDTO = z.infer<typeof changePasswordSchema>
