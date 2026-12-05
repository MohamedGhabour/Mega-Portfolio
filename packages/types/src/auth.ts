export type UserRole = 'super_admin' | 'editor' | 'visitor'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: UserRole
}

export interface TokenPair {
  accessToken: string
  expiresIn: number
}

export interface AdminLoginStep1Response {
  status: 'mfa_required'
  tempToken: string
  mfaEnrolled: boolean
}

export interface AdminLoginStep2Response {
  accessToken: string
  expiresIn: number
  user: AuthUser
}

export interface MfaSetupResult {
  secret: string
  uri: string
  qrCode: string
}

export interface MfaEnrollResult {
  backupCodes: string[]
}
