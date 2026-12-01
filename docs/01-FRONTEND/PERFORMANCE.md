# Performance

Target: Lighthouse performance score ≥ 90 on all public pages. Core Web Vitals within Google's "Good" thresholds.

---

## Core Web Vitals Targets

| Metric | Target | Description |
|--------|--------|-------------|
| LCP (Largest Contentful Paint) | < 2.5 seconds | Main content visible |
| INP (Interaction to Next Paint) | < 200ms | Responsiveness to user input |
| CLS (Cumulative Layout Shift) | < 0.1 | Visual stability |

---

## Image Optimization

All images must use `next/image`. Direct `<img>` tags are only allowed for SVG icons.

### Required Properties

```tsx
// Hero image (above the fold) — use priority
<Image
  src={hero.imageUrl}
  alt={hero.alt}
  width={1200}
  height={600}
  priority            // Preloads — eliminates LCP delay
  sizes="100vw"
/>

// Content image (below the fold)
<Image
  src={project.coverImageUrl}
  alt={project.title}
  width={800}
  height={450}
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
  placeholder="blur"
  blurDataURL={project.blurHash}  // from backend or generated at upload
/>
```

### next/image Configuration

```typescript
// next.config.ts
export default withNextIntl({
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.r2.cloudflarestorage.com',
      },
      {
        protocol: 'https',
        hostname: 'your-r2-public-domain.com',  // R2 public bucket domain
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',  // Google profile pictures
      },
    ],
  },
})
```

### CLS Prevention

Images without explicit dimensions cause layout shift. Requirements:
- Always set `width` and `height` or use `fill` with a sized parent
- Use `placeholder="blur"` with a `blurDataURL` to show a placeholder while loading
- Never use unsized containers for images

---

## Font Optimization

```typescript
// app/layout.tsx
import { Inter, Noto_Sans_Arabic } from 'next/font/google'

// next/font automatically:
// 1. Downloads font files at build time (no runtime Google Fonts request)
// 2. Self-hosts font files
// 3. Generates font-face with font-display: swap
// 4. Inlines font preconnect/preload hints

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  preload: true,  // preloads for LCP
})

const notoArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  variable: '--font-arabic',
  display: 'swap',
  preload: false,  // only needed on Arabic pages
})
```

---

## JavaScript Bundle Management

### Code Splitting

Next.js automatically splits:
- Per-page bundles (each route loads only its code)
- Shared vendor chunks

Additional splitting:
- Dynamic imports for heavy components (rich text viewer, YouTube player):

```typescript
import dynamic from 'next/dynamic'

const YouTubeEmbed = dynamic(() => import('@/features/social/youtube-embed'), {
  loading: () => <div className="aspect-video bg-surface animate-pulse" />,
  ssr: false,  // Only needed in browser
})
```

### Bundle Size Targets

| Bundle | Target |
|--------|--------|
| Main page JS (gzipped) | < 150 KB |
| Per-page JS (gzipped) | < 50 KB additional |
| Total initial load | < 250 KB gzipped |

### Bundle Analysis

```bash
# Analyze bundle size
ANALYZE=true pnpm build

# Install analyzer
pnpm add -D @next/bundle-analyzer
```

```typescript
// next.config.ts
import { withNextBundleAnalyzer } from '@next/bundle-analyzer'

const withBundleAnalyzer = withNextBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

export default withBundleAnalyzer(withNextIntl({ /* ... */ }))
```

---

## Third-Party Script Loading

Third-party scripts must not block rendering.

```typescript
// app/[locale]/layout.tsx
import Script from 'next/script'

// Analytics — load after page is interactive
<Script
  src="https://analytics.example.com/script.js"
  strategy="lazyOnload"
  defer
/>

// Google Tag Manager (if used) — afterInteractive
<Script id="gtm" strategy="afterInteractive">
  {`(function(w,d,s,l,i){...})(window,document,'script','dataLayer','GTM-XXXXX')`}
</Script>
```

| Strategy | When to use |
|----------|-------------|
| `beforeInteractive` | Critical scripts only (none expected) |
| `afterInteractive` | Analytics that need early data |
| `lazyOnload` | Non-critical third-party scripts |
| `worker` | Scripts that can run in a Web Worker |

---

## Caching Strategy

### CDN Caching (Cloudflare)

| Content | Cache TTL |
|---------|----------|
| Static HTML (SSG) | 1 hour (Cloudflare CDN) |
| Images from R2 | 1 year (`Cache-Control: max-age=31536000`) |
| JS/CSS chunks | 1 year (content-hashed filenames) |
| API responses | 0 (no CDN caching for API) |

### Next.js Data Cache

| Pattern | Lifetime |
|---------|---------|
| `fetch` with `force-cache` | Until next deploy or `revalidateTag` |
| `fetch` with `revalidate: N` | N seconds |
| `fetch` with `no-store` | No cache (SSR) |

---

## Rendering Strategy Impact on Performance

| Page | Strategy | Why | LCP Impact |
|------|----------|-----|-----------|
| Home | SSG | Served from CDN | Minimal |
| Projects list | SSG | Static content | Minimal |
| Project detail | SSG | Static case study | Minimal |
| Blog post | ISR (60s) | Mostly static | Minimal |
| Booking | SSR | Real-time availability | Moderate |
| Account | SSR | User-specific | Moderate |

SSG pages served from Cloudflare CDN will have the fastest TTFB. SSR pages hit the backend on each request.

---

## Performance Monitoring

```bash
# Run Lighthouse CI locally
pnpm dlx lighthouse https://mohamed-ghabour.info --view

# In CI (GitHub Actions)
# See CI_CD.md for Lighthouse CI configuration
```

Lighthouse CI thresholds in `.lighthouserc.js`:

```javascript
module.exports = {
  ci: {
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
        'categories:seo': ['warn', { minScore: 0.9 }],
      },
    },
  },
}
```

---

## Related Documents

- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) — Rendering strategies
- [DESIGN_SYSTEM_CONTRACT.md](DESIGN_SYSTEM_CONTRACT.md) — Asset management pipeline
- [TESTING_STRATEGY.md](TESTING_STRATEGY.md) — Lighthouse CI integration
