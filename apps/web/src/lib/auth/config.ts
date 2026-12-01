import type { NextAuthConfig } from 'next-auth'
import Google from 'next-auth/providers/google'

export const authConfig = {
  providers: [
    Google({
      clientId: process.env['AUTH_GOOGLE_ID'] ?? '',
      clientSecret: process.env['AUTH_GOOGLE_SECRET'] ?? '',
    }),
  ],
  pages: {
    signIn: '/en/account/sign-in',
    error: '/en/account/sign-in',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isAccountPage = nextUrl.pathname.includes('/account')
      if (isAccountPage && !isLoggedIn) return false
      return true
    },
  },
} satisfies NextAuthConfig
