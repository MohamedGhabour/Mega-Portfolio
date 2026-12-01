# Requirements

## Functional Requirements

### FR-AUTH — Authentication

| ID | Requirement |
|----|-------------|
| FR-AUTH-001 | Visitors may sign in using Google OAuth (optional — portfolio is accessible without an account) |
| FR-AUTH-002 | Authenticated visitors can access a personal account page |
| FR-AUTH-003 | Authenticated visitors can view their booking history |
| FR-AUTH-004 | Admin authentication requires email + password |
| FR-AUTH-005 | Admin authentication requires TOTP MFA after correct password |
| FR-AUTH-006 | Admin sessions expire after 8 hours of inactivity |
| FR-AUTH-007 | Failed login attempts are rate-limited (5 attempts per 15 minutes) |
| FR-AUTH-008 | Admin can reset their own password via secure email link |
| FR-AUTH-009 | Sign-out clears all session cookies |

### FR-CONTENT — Content Management

| ID | Requirement |
|----|-------------|
| FR-CONTENT-001 | Admin can create, read, update, and soft-delete Projects |
| FR-CONTENT-002 | Projects have: title, slug, summary, full case study content (rich text), technologies used, live URL, source URL, featured image, gallery images, start/end dates, status (draft/published) |
| FR-CONTENT-003 | Admin can create, read, update, and soft-delete Blog Posts |
| FR-CONTENT-004 | Blog posts support rich text with code blocks, images, and headings |
| FR-CONTENT-005 | Admin can manage Skills with categories and proficiency levels |
| FR-CONTENT-006 | Admin can manage Experience entries (company, role, dates, description, technologies) |
| FR-CONTENT-007 | Admin can manage Services (title, description, price range, duration, booking enabled flag) |
| FR-CONTENT-008 | All content entities support English and Arabic fields independently |
| FR-CONTENT-009 | Published content appears on the public site within 60 seconds of saving |
| FR-CONTENT-010 | Admin can manage Social Links (platform, URL, display label, visibility) |
| FR-CONTENT-011 | Admin can configure SEO metadata (title, description, OG image) per page |

### FR-BOOKING — Appointment Booking

| ID | Requirement |
|----|-------------|
| FR-BOOKING-001 | Visitors can view available time slots |
| FR-BOOKING-002 | Visitors can submit a booking request with: name, email, service, date/time, timezone, message |
| FR-BOOKING-003 | The system prevents double bookings for the same slot |
| FR-BOOKING-004 | Visitor receives an email confirmation upon booking submission |
| FR-BOOKING-005 | Admin receives an email notification for new booking requests |
| FR-BOOKING-006 | Admin can confirm or cancel bookings from the admin panel |
| FR-BOOKING-007 | Visitor receives email notification when booking is confirmed or cancelled |
| FR-BOOKING-008 | Admin can configure available working hours per day of week |
| FR-BOOKING-009 | Admin can block specific dates (vacations, unavailability) |
| FR-BOOKING-010 | Available slots respect the owner's configured timezone |

### FR-CONTACT — Contact and Leads

| ID | Requirement |
|----|-------------|
| FR-CONTACT-001 | Visitors can submit a contact inquiry with: name, email, subject, message |
| FR-CONTACT-002 | Contact form submissions are rate-limited (5 submissions per hour per IP) |
| FR-CONTACT-003 | Spam protection is applied to contact submissions |
| FR-CONTACT-004 | Admin receives email notification for new contact inquiries |
| FR-CONTACT-005 | Admin can view, reply-to, and archive contact inquiries in the admin panel |
| FR-CONTACT-006 | Visitor receives a confirmation email after submission |

### FR-MEDIA — Media Management

| ID | Requirement |
|----|-------------|
| FR-MEDIA-001 | Admin can upload images, videos, and documents via the media library |
| FR-MEDIA-002 | Uploaded files are stored in Cloudflare R2 |
| FR-MEDIA-003 | Images are optimized on delivery via Cloudflare CDN or next/image |
| FR-MEDIA-004 | File uploads are validated for type (allowlist) and size (max 10 MB per file) |
| FR-MEDIA-005 | Admin can delete media assets (with confirmation) |
| FR-MEDIA-006 | Deleted assets check for active references before permanent removal |

### FR-I18N — Internationalization

| ID | Requirement |
|----|-------------|
| FR-I18N-001 | All public pages are available in English (`/en`) and Arabic (`/ar`) |
| FR-I18N-002 | Arabic pages render in RTL layout |
| FR-I18N-003 | Language switcher is available on all public pages |
| FR-I18N-004 | Date, time, and number formatting respects the active locale |
| FR-I18N-005 | Missing translations fall back to English without crashing |

### FR-SEO — Search Engine Optimization

| ID | Requirement |
|----|-------------|
| FR-SEO-001 | Every public page has a unique title and description |
| FR-SEO-002 | Open Graph images are generated for all pages |
| FR-SEO-003 | JSON-LD structured data is present on appropriate pages |
| FR-SEO-004 | sitemap.xml is auto-generated and includes all public pages |
| FR-SEO-005 | robots.txt excludes admin and API routes |
| FR-SEO-006 | Canonical URLs are set on all pages |
| FR-SEO-007 | hreflang tags are present for EN/AR alternates |

### FR-ANALYTICS — Analytics

| ID | Requirement |
|----|-------------|
| FR-ANALYTICS-001 | Page views and unique visitors are tracked without cookies where possible |
| FR-ANALYTICS-002 | Admin can view traffic data in a dashboard widget |
| FR-ANALYTICS-003 | Analytics script does not block page rendering |

---

## Non-Functional Requirements

### NFR-PERFORMANCE

| ID | Requirement |
|----|-------------|
| NFR-PERF-001 | LCP (Largest Contentful Paint) < 2.5 seconds on 4G connection |
| NFR-PERF-002 | INP (Interaction to Next Paint) < 200 milliseconds |
| NFR-PERF-003 | CLS (Cumulative Layout Shift) < 0.1 |
| NFR-PERF-004 | Lighthouse performance score ≥ 90 on all public pages |
| NFR-PERF-005 | Initial JS bundle < 150 KB (gzipped) for the main route |
| NFR-PERF-006 | Static portfolio pages are served from CDN cache |

### NFR-SECURITY

| ID | Requirement |
|----|-------------|
| NFR-SEC-001 | All HTTP traffic is redirected to HTTPS |
| NFR-SEC-002 | TLS 1.2 minimum; TLS 1.3 preferred |
| NFR-SEC-003 | Content Security Policy header is set on all responses |
| NFR-SEC-004 | No secrets or credentials exist in the source repository |
| NFR-SEC-005 | npm audit reports zero high-severity vulnerabilities at deploy |
| NFR-SEC-006 | MongoDB is not exposed to the public internet |
| NFR-SEC-007 | File uploads validate MIME type and file size server-side |
| NFR-SEC-008 | API endpoints are protected against CSRF via SameSite=Strict cookies |

### NFR-ACCESSIBILITY

| ID | Requirement |
|----|-------------|
| NFR-A11Y-001 | WCAG 2.1 Level AA compliance on all public pages |
| NFR-A11Y-002 | All interactive elements are keyboard navigable |
| NFR-A11Y-003 | Color contrast ratio ≥ 4.5:1 for normal text |
| NFR-A11Y-004 | All images have descriptive alt text |
| NFR-A11Y-005 | Focus indicators are visible and consistent |
| NFR-A11Y-006 | Motion is reduced when `prefers-reduced-motion` is set |

### NFR-RELIABILITY

| ID | Requirement |
|----|-------------|
| NFR-REL-001 | System uptime ≥ 99.5% per month |
| NFR-REL-002 | MongoDB backups run daily with 30-day retention |
| NFR-REL-003 | Backend health endpoint responds within 500 ms |
| NFR-REL-004 | System recovers from container crash via Docker restart policy |

### NFR-MAINTAINABILITY

| ID | Requirement |
|----|-------------|
| NFR-MAINT-001 | Zero TypeScript errors in CI |
| NFR-MAINT-002 | ESLint passes with zero errors in CI |
| NFR-MAINT-003 | Test coverage ≥ 70% on backend business logic |
| NFR-MAINT-004 | All environment variables are documented in `.env.example` files |
| NFR-MAINT-005 | A new content item can be added in < 10 minutes via admin panel |
