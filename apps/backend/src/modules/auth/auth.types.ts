export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface AdminLoginContext {
  status: 'mfa_required'
  tempToken: string
  mfaEnrolled: boolean
}

export interface MfaSetupResult {
  secret: string
  uri: string
  qrCode: string
}

export interface MfaEnrollResult {
  backupCodes: string[]
}

export interface AuthUser {
  id: string
  email: string
  name: string
  role: 'super_admin' | 'editor' | 'visitor'
}

export interface VisitorAuthResult {
  accessToken: string
  user: AuthUser
}
