import { signIn } from '@/auth'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Sign In' }

export default function SignInPage() {
  return (
    <main>
      <h1>Sign In</h1>
      <form
        action={async () => {
          'use server'
          await signIn('google', { redirectTo: '/en/account' })
        }}
      >
        <button type="submit">Sign in with Google</button>
      </form>
    </main>
  )
}
