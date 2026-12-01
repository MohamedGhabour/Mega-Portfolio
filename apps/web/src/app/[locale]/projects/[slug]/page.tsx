import type { Metadata } from 'next'

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return { title: slug }
}

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params
  return (
    <main>
      <h1>Project: {slug}</h1>
    </main>
  )
}
