import type { AuthUser } from '@mega/types'

interface AuthState {
  accessToken: string | null
  user: AuthUser | null
}

const state: AuthState = {
  accessToken: null,
  user: null,
}

export const tokenStore = {
  getToken: () => state.accessToken,
  getUser: () => state.user,
  isAuthenticated: () => state.accessToken !== null,

  setAuth: (accessToken: string, user: AuthUser) => {
    state.accessToken = accessToken
    state.user = user
  },

  clearAuth: () => {
    state.accessToken = null
    state.user = null
  },
}
