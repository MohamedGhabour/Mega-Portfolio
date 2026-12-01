import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    template: '%s | Mohamed Ghabour',
    default: 'Mohamed Ghabour — Full-Stack Software Engineer',
  },
  description: 'Full-Stack Software Engineer specializing in modern web applications.',
  metadataBase: new URL('https://mohamed-ghabour.info'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}
