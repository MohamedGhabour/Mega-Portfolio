import axios from 'axios'
import { tokenStore } from '../store/auth'

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
})

api.interceptors.request.use((config) => {
  const token = tokenStore.getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshing: Promise<string> | null = null

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        if (!refreshing) {
          refreshing = axios
            .post<{ data: { accessToken: string; user: { id: string; email: string; name: string; role: 'super_admin' | 'editor' | 'visitor' } } }>(
              '/api/v1/auth/admin/refresh',
              {},
              { withCredentials: true }
            )
            .then((res) => {
              const { accessToken, user } = res.data.data
              tokenStore.setAuth(accessToken, user)
              return accessToken
            })
            .finally(() => { refreshing = null })
        }
        const newToken = await refreshing
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch {
        tokenStore.clearAuth()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)
