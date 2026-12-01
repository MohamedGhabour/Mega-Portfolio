import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'My Account' }

export default async function AccountPage() {
  const session = await auth()

  if (!session) {
    redirect('/en')
  }

  return (
    <main>
      <h1>My Account</h1>
      <p>Welcome, {session.user?.name}</p>
    </main>
  )
}
