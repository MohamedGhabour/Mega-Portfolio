export interface TokenPair {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface AdminLoginContext {
  email: string
  password: string
  totpCode?: string
}

export interface MfaSetupResult {
  secret: string
  qrCodeUrl: string
  backupCodes: string[]
}
