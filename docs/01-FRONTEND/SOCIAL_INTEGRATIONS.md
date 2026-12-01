# Social Integrations

This document covers the display components for GitHub data, LinkedIn, YouTube embeds, and social share metadata.

---

## GitHub Public Data

GitHub public repository and contribution data is fetched server-side (no API key required for public data, but rate limits apply).

### Caching Strategy

GitHub API rate limits unauthenticated requests to 60/hour. All GitHub fetches use a generous cache TTL:

```typescript
// lib/api/github.ts
const GITHUB_USERNAME = 'MohamedGhabour'
const GITHUB_API = 'https://api.github.com'

export async function fetchPinnedRepos() {
  const response = await fetch(`${GITHUB_API}/users/${GITHUB_USERNAME}/repos?sort=stars&per_page=6`, {
    headers: {
      Accept: 'application/vnd.github.v3+json',
      // Add GITHUB_TOKEN from env if available, for higher rate limits
      ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }),
    },
    next: {
      revalidate: 3600,  // Cache for 1 hour — well within rate limits
      tags: ['github'],
    },
  })

  if (!response.ok) {
    // Return cached/fallback data rather than crashing the page
    return []
  }

  return response.json()
}
```

**Rate limit protection:** The backend fetches GitHub data server-side during ISR/SSG. Even with 60 requests/hour, the site's static pages are only regenerated occasionally. If a personal access token is available, add it to increase the limit to 5000/hour.

### GitHub Stats Component

```tsx
// features/social/github-stats.tsx — Server Component
import { fetchPinnedRepos } from '@/lib/api/github'

export async function GitHubStats({ locale }: { locale: string }) {
  const repos = await fetchPinnedRepos()

  if (!repos.length) {
    return null  // Graceful degradation — don't show broken widget
  }

  return (
    <section aria-label="Open source projects">
      <ul role="list">
        {repos.map((repo) => (
          <li key={repo.id}>
            <a href={repo.html_url} target="_blank" rel="noopener noreferrer">
              {repo.name}
            </a>
            <span>{repo.stargazers_count} ⭐</span>
            <span>{repo.language}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
```

---

## LinkedIn Display

LinkedIn's API requires OAuth and has restrictive terms of service for data display. **Do not integrate the LinkedIn API.**

Display LinkedIn as a profile link only:

```tsx
// features/social/social-links.tsx — Server Component
export async function SocialLinks() {
  const settings = await fetchSocialLinks()

  return (
    <ul role="list" aria-label="Social profiles">
      {settings.links.map((link) => (
        link.visible && (
          <li key={link.platform}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer me"  // 'me' for rel=me microformat
              aria-label={`${link.platform} profile (opens in new tab)`}
            >
              <SocialIcon platform={link.platform} aria-hidden />
              {link.label}
            </a>
          </li>
        )
      ))}
    </ul>
  )
}
```

The `rel="me"` attribute enables IndieWeb profile verification.

---

## YouTube Embed

YouTube embeds are loaded lazily to prevent their scripts from impacting page performance.

```tsx
// features/social/youtube-embed.tsx — Client Component
'use client'

import { useState } from 'react'

interface YouTubeEmbedProps {
  videoId: string
  title: string
}

export function YouTubeEmbed({ videoId, title }: YouTubeEmbedProps) {
  const [loaded, setLoaded] = useState(false)

  if (!loaded) {
    return (
      <button
        className="relative aspect-video w-full bg-surface cursor-pointer group"
        onClick={() => setLoaded(true)}
        aria-label={`Play video: ${title}`}
      >
        {/* Thumbnail — loaded via next/image */}
        <img
          src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
          alt=""
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <PlayIcon className="w-16 h-16 text-white group-hover:scale-110 transition-transform" aria-hidden />
        </div>
      </button>
    )
  }

  return (
    <iframe
      src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
      title={title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className="aspect-video w-full"
    />
  )
}
```

This "lite YouTube" pattern:
- Shows a thumbnail until the user clicks (no YouTube scripts loaded)
- Loads the actual iframe only on user interaction
- Saves 400–600 KB of third-party JS per video on the initial page load

---

## Social Share Metadata

Social sharing metadata (OG tags, Twitter cards) is handled by the Metadata API — see [SEO_AND_METADATA.md](SEO_AND_METADATA.md).

For page-level sharing buttons:

```tsx
// components/common/share-buttons.tsx — Client Component
'use client'

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const encoded = {
    url: encodeURIComponent(url),
    title: encodeURIComponent(title),
  }

  const links = [
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded.url}`,
    },
    {
      name: 'X (Twitter)',
      href: `https://twitter.com/intent/tweet?url=${encoded.url}&text=${encoded.title}`,
    },
  ]

  return (
    <ul role="list" aria-label="Share this page">
      {links.map((link) => (
        <li key={link.name}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${link.name} (opens in new tab)`}
          >
            {link.name}
          </a>
        </li>
      ))}
    </ul>
  )
}
```

---

## Component Contracts

| Component | Type | Data Source | Fallback |
|-----------|------|-------------|---------|
| `GitHubStats` | Server | GitHub REST API | Hidden (no error shown) |
| `SocialLinks` | Server | Backend settings | Empty (no links shown) |
| `YouTubeEmbed` | Client | YouTube via iframe | Thumbnail with play button always |
| `ShareButtons` | Client | URL props | Always renders |

All social components degrade gracefully — a third-party API outage must not break the page.

---

## Related Documents

- [SEO_AND_METADATA.md](SEO_AND_METADATA.md) — OG and Twitter card metadata
- [docs/03-BACKEND/INTEGRATIONS.md](../03-BACKEND/INTEGRATIONS.md) — GitHub API caching on backend
