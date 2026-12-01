# Content Management

This document covers the CRUD interfaces for all content entities: projects, blog posts, skills, experience, and services.

---

## Multilingual Fields

All content entities support English and Arabic independently. The UI shows both language fields side-by-side (or in tabs) for every translatable field.

```typescript
// packages/types/src/i18n.ts
export type LocalizedString = {
  en: string
  ar: string
}

export type LocalizedRichText = {
  en: string  // HTML
  ar: string  // HTML
}
```

**Requirement:** Neither language is mandatory — an article can be published in English only. The frontend falls back to English if the Arabic translation is missing (see [INTERNATIONALIZATION.md](../01-FRONTEND/INTERNATIONALIZATION.md)).

---

## Projects

### Data Model

```typescript
interface Project {
  id: string
  slug: string                  // auto-generated from en title, editable
  title: LocalizedString
  summary: LocalizedString      // 1-3 sentences for listing page
  content: LocalizedRichText    // Full case study
  technologies: string[]        // tag list
  liveUrl?: string
  sourceUrl?: string
  coverImage: MediaAsset
  galleryImages: MediaAsset[]
  startDate: string             // YYYY-MM
  endDate?: string              // null = ongoing
  status: 'draft' | 'published'
  seo: SEOFields
  createdAt: string
  updatedAt: string
}
```

### Admin UI Requirements

| Feature | Description |
|---------|-------------|
| Project list | Table with title, status, technologies, dates. Filterable by status. |
| Create/Edit form | EN/AR title, summary, rich text editor, tech tags, URLs, cover image picker, gallery manager, date range, status toggle, SEO section |
| Slug editor | Auto-generated, manually overridable. Slug change triggers warning (URL change breaks existing links) |
| Delete | Soft delete (sets `deletedAt`). Confirmation dialog. |
| Publish toggle | Changes `status`. Triggers backend ISR revalidation call. |

### API Contracts

```
GET    /api/v1/projects          → list (admin view — includes drafts)
POST   /api/v1/projects          → create
GET    /api/v1/projects/:id      → get by ID
PUT    /api/v1/projects/:id      → update
DELETE /api/v1/projects/:id      → soft delete
POST   /api/v1/projects/:id/publish   → publish
POST   /api/v1/projects/:id/unpublish → unpublish
```

---

## Blog Posts

### Data Model

```typescript
interface BlogPost {
  id: string
  slug: string
  title: LocalizedString
  summary: LocalizedString
  content: LocalizedRichText    // TipTap HTML
  coverImage?: MediaAsset
  tags: string[]
  readingTime?: number          // auto-calculated from en content word count
  status: 'draft' | 'published'
  publishedAt?: string
  seo: SEOFields
  createdAt: string
  updatedAt: string
}
```

### Rich Text Editor (TipTap)

The blog editor uses TipTap with these extensions:
- `StarterKit` (headings h2-h4, bold, italic, lists, blockquote, code, horizontal rule)
- `Image` (insert from media library, not upload inline)
- `Link` (auto-link detection, external link `rel="noopener noreferrer"`)
- `CodeBlockLowlight` (syntax highlighting via lowlight/highlight.js)
- `Placeholder`
- Character count

**Security note:** TipTap's `getHTML()` output is sanitized by the backend before storage. The admin does not need a sanitizer since only trusted admins can write content.

### API Contracts

```
GET    /api/v1/blog              → list (admin view)
POST   /api/v1/blog              → create
GET    /api/v1/blog/:id          → get by ID
PUT    /api/v1/blog/:id          → update
DELETE /api/v1/blog/:id          → soft delete
POST   /api/v1/blog/:id/publish  → publish
```

---

## Skills

### Data Model

```typescript
interface Skill {
  id: string
  name: LocalizedString
  category: LocalizedString       // e.g., "Frontend", "Backend", "DevOps"
  proficiency: 1 | 2 | 3 | 4 | 5 // 1=Familiar, 5=Expert
  iconUrl?: string                // Simple icon URL
  yearsOfExperience?: number
  order: number                   // Display order within category
}
```

### Admin UI Requirements

- Group by category (drag-to-reorder within category)
- Proficiency visual selector (1–5 stars or similar)
- Category quick-create (new category inline)

### API Contracts

```
GET    /api/v1/skills           → list all
POST   /api/v1/skills           → create
PUT    /api/v1/skills/:id       → update
DELETE /api/v1/skills/:id       → delete
PUT    /api/v1/skills/reorder   → update display order
```

---

## Experience

### Data Model

```typescript
interface Experience {
  id: string
  company: LocalizedString
  role: LocalizedString
  description: LocalizedString
  technologies: string[]
  startDate: string               // YYYY-MM
  endDate?: string                // null = current
  companyUrl?: string
  logoUrl?: string
  order: number
}
```

### API Contracts

```
GET    /api/v1/experience        → list
POST   /api/v1/experience        → create
PUT    /api/v1/experience/:id    → update
DELETE /api/v1/experience/:id    → delete
```

---

## Services

### Data Model

```typescript
interface Service {
  id: string
  title: LocalizedString
  description: LocalizedString
  priceRange?: LocalizedString    // e.g., "$500–$2000" — localized currency display
  duration?: string               // e.g., "2–4 weeks"
  bookingEnabled: boolean         // If true, appears in booking flow
  order: number
}
```

### API Contracts

```
GET    /api/v1/services          → list
POST   /api/v1/services          → create
PUT    /api/v1/services/:id      → update
DELETE /api/v1/services/:id      → delete
```

---

## Social Links

### Data Model

```typescript
interface SocialLink {
  id: string
  platform: 'github' | 'linkedin' | 'twitter' | 'youtube' | 'email' | string
  url: string
  label: LocalizedString
  visible: boolean
  order: number
}
```

### Admin UI Requirements

- Drag-to-reorder
- Toggle visibility per platform
- Quick URL validation

### API Contracts

```
GET    /api/v1/settings/social   → list all social links
PUT    /api/v1/settings/social   → update all (array replace)
```

---

## SEO Fields

Every content entity with a public page has SEO fields:

```typescript
interface SEOFields {
  title?: LocalizedString         // Page title override (falls back to content title)
  description?: LocalizedString   // Meta description
  ogImage?: MediaAsset            // OG image (falls back to coverImage or default)
}
```

The admin form shows an SEO accordion section at the bottom of every content form.

---

## Related Documents

- [MEDIA_MANAGEMENT.md](MEDIA_MANAGEMENT.md) — Media asset picker
- [docs/03-BACKEND/MODULE_CONTRACTS.md](../03-BACKEND/MODULE_CONTRACTS.md) — Full API contracts
