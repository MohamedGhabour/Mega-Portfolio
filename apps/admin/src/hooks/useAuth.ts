import { useState, useCallback } from 'react'
import { api } from '../lib/api'
import { tokenStore } from '../store/auth'
import type { AdminLoginStep1Response, AdminLoginStep2Response } from '@mega/types'

export function useAuth() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loginStep1 = useCallback(async (email: string, password: string): Promise<AdminLoginStep1Response> => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post<{ data: AdminLoginStep1Response }>('/auth/admin/login', { email, password })
      return res.data.data
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Login failed'
      setError(msg)
      throw new Error(msg)
    } finally {
      setLoading(false)
    }
  }, [])

  const loginStep2 = useCallback(async (tempToken: string, totpCode: string): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.post<{ data: AdminLoginStep2Response }>('/auth/admin/mfa', { tempToken, code: totpCode })
      const { accessToken, user } = res.data.data
      tokenStore.setAuth(accessToken, user)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'MFA verification failed'
      setError(msg)
      throw new Error(msg)
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/admin/logout')
    } finally {
      tokenStore.clearAuth()
      window.location.href = '/login'
    }
  }, [])

  return { loginStep1, loginStep2, logout, loading, error }
}
