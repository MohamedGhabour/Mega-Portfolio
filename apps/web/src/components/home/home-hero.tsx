import Elias from '@/components/ui/elias-author-hero'
import type { EliasBook } from '@/components/ui/elias-author-hero'
import type { SiteImage } from '@/lib/api/settings'
import './hero-fonts.css'

interface HeroProject {
  slug: string
  title: { en: string }
  summary: { en: string }
  tags: string[]
}

const ARTS: EliasBook['art'][] = ['sunrise', 'lamp', 'path', 'days']
const COLORS: EliasBook['colors'][] = [
  { cover: '#f8dccb', type: '#171412', spine: '#ff9f80' },
  { cover: '#d3e3d2', type: '#171412', spine: '#8fb59a' },
  { cover: '#e2daf0', type: '#171412', spine: '#b4a6d8' },
  { cover: '#d3e6f1', type: '#171412', spine: '#a3c8de' },
]

function toCoverLines(title: string): string[] {
  const MAX = 7
  const words = title.split(/[\s-]+/).filter(Boolean).flatMap((w) => {
    if (w.length <= MAX) return [w]
    const parts: string[] = []
    for (let i = 0; i < w.length; i += MAX - 1) parts.push(w.slice(i, i + MAX - 1))
    return parts.map((p, i) => (i < parts.length - 1 ? p + '-' : p))
  })
  const lines: string[] = []
  for (const w of words) {
    const last = lines[lines.length - 1]
    if (last && !last.endsWith('-') && (last + ' ' + w).length <= MAX) lines[lines.length - 1] = last + ' ' + w
    else lines.push(w)
  }
  return lines.slice(0, 4)
}

export function HomeHero({ portrait, logo, projects }: { portrait: SiteImage | null; logo: SiteImage | null; projects: HeroProject[] }) {
  const books: EliasBook[] = projects.slice(0, 4).map((p, i) => ({
    label: i === 0 ? 'Latest Project' : 'Also built',
    title: p.title.en,
    coverLines: toCoverLines(p.title.en),
    topics: p.tags.slice(0, 3),
    art: ARTS[i % ARTS.length]!,
    colors: COLORS[i % COLORS.length]!,
    chapter: 'Case study',
    chapterTitle: p.title.en,
    text: p.summary.en,
  }))

  return (
    <div className="-mt-16">
      <Elias
        brand={{ name: 'Ghabour', href: '/', ...(logo ? { logo } : {}) }}
        navLinks={{
          left: [
            { label: 'Home', href: '/', active: true },
            { label: 'About', href: '/about' },
            { label: 'Projects', href: '/projects' },
          ],
          right: [
            { label: 'Blog', href: '/blog' },
            { label: 'Services', href: '/services' },
          ],
        }}
        navCta={{ label: 'Contact', href: '/contact' }}
        name={{ first: 'Mohamed', last: 'Ghabour' }}
        intro={{
          roles: ['Developer', 'Builder', 'Problem solver'],
          headline: ['Products and ideas', 'built for a better', 'web.'],
          description: 'I design and build fast, secure, and thoughtful web products — from idea to production.',
        }}
        {...(portrait ? { portrait: { ...portrait, alt: 'Mohamed Ghabour' } } : {})}
        {...(books.length ? { books } : {})}
        bookCard={{ href: '/projects', open: 'Open', close: 'Close and show the next project', folio: '1' }}
        letter={{
          eyebrow: 'A letter to tomorrow',
          greeting: 'Dear tomorrow,',
          stamp: 'Seal & send',
          postmark: 'Tomorrow',
          seal: 'M',
          sealing: 'Sealed for tomorrow',
          messages: [
            'I will ship one thing today that makes someone’s work easier.',
            'I will write code that the next person is glad to read.',
            'I will measure before I optimize, and listen before I build.',
            'I will keep learning, one honest commit at a time.',
          ],
          counter: 'Letter',
        }}
        socialLinks={[
          { label: 'LinkedIn', href: 'https://www.linkedin.com' },
          { label: 'GitHub', href: 'https://github.com/mohamedghabour6-cyber' },
        ]}
      />
    </div>
  )
}
