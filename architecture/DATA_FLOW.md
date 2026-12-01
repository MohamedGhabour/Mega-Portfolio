# Data Flow

Key sequence diagrams for the most important system interactions.

---

## 1. Visitor Browses Projects (SSG/ISR)

```
Browser            Cloudflare CDN        Next.js (VPS)       Backend API        MongoDB
   │                     │                     │                   │                │
   │  GET /en/projects    │                     │                   │                │
   │─────────────────────►│                     │                   │                │
   │                     │ Cache HIT?           │                   │                │
   │                     │ Yes: return cached   │                   │                │
   │◄────────────────────│ HTML immediately     │                   │                │
   │                     │                     │                   │                │
   │                     │ Cache MISS or stale  │                   │                │
   │                     │─────────────────────►│                   │                │
   │                     │                     │ fetch('/api/v1/   │                │
   │                     │                     │  projects')       │                │
   │                     │                     │──────────────────►│                │
   │                     │                     │                   │  find()        │
   │                     │                     │                   │───────────────►│
   │                     │                     │                   │◄───────────────│
   │                     │                     │◄──────────────────│                │
   │                     │◄─────────────────────│ HTML (ISR, 60s)  │                │
   │◄────────────────────│                     │                   │                │
```

---

## 2. Visitor Signs In with Google

```
Browser            Next.js          Auth.js          Google        Backend API      MongoDB
   │                   │               │                 │               │               │
   │  Click "Sign in"  │               │                 │               │               │
   │──────────────────►│               │                 │               │               │
   │                   │  Redirect to  │                 │               │               │
   │                   │  Google OAuth │                 │               │               │
   │◄──────────────────│               │                 │               │               │
   │  Google consent screen            │                 │               │               │
   │──────────────────────────────────────────────────► │               │               │
   │◄────────────────────────────────────────────────── │  code         │               │
   │  Redirect /api/auth/callback/google               │               │               │
   │──────────────────►│               │                 │               │               │
   │                   │  Exchange code│                 │               │               │
   │                   │──────────────►│                 │               │               │
   │                   │               │  token exchange │               │               │
   │                   │               │────────────────►│               │               │
   │                   │               │◄────────────────│  ID token     │               │
   │                   │               │  POST /auth/google               │               │
   │                   │               │───────────────────────────────► │               │
   │                   │               │                 │  verifyIdToken │               │
   │                   │               │                 │◄────────────── │               │
   │                   │               │                 │───────────────►│               │
   │                   │               │                 │               │  findOrCreate │
   │                   │               │                 │               │───────────────►
   │                   │               │                 │               │◄───────────────
   │                   │               │◄──────────────────────────────── │  JWT tokens   │
   │                   │◄──────────────│  Session created                 │               │
   │◄──────────────────│               │                                  │               │
   │  Redirect to /en  │               │                                  │               │
```

---

## 3. Admin Creates a Project

```
Admin Browser       Admin Panel SPA      Backend API          MongoDB         Next.js ISR
      │                   │                   │                   │                 │
      │  Fill form         │                   │                   │                 │
      │──────────────────►│                   │                   │                 │
      │  Submit            │  POST /projects   │                   │                 │
      │                   │──────────────────►│                   │                 │
      │                   │  Authorization: Bearer <admin-token>   │                 │
      │                   │                   │  Validate Zod     │                 │
      │                   │                   │  requireRole(admin)                │
      │                   │                   │  create()         │                 │
      │                   │                   │──────────────────►│                 │
      │                   │                   │◄──────────────────│                 │
      │                   │◄──────────────────│  201 Created       │                 │
      │                   │                   │                   │                 │
      │  Navigate to list  │                   │                   │                 │
```

---

## 4. Admin Publishes a Project (triggers ISR)

```
Admin Browser       Backend API         Next.js ISR        MongoDB
      │                  │                   │                 │
      │  POST /projects/:id/publish          │                 │
      │─────────────────►│                   │                 │
      │                  │  status = published │               │
      │                  │  publishedAt = now │                 │
      │                  │─────────────────────────────────────►
      │                  │◄─────────────────────────────────────
      │                  │                   │                 │
      │                  │  POST /api/revalidate                │
      │                  │  { tag: 'projects', secret: ... }   │
      │                  │──────────────────►│                 │
      │                  │                   │  revalidateTag  │
      │                  │                   │  ('projects')   │
      │                  │◄──────────────────│  200 OK         │
      │◄─────────────────│  200 OK           │                 │
      │                  │                   │                 │
      │                  │  Next request to /en/projects gets fresh data
```

---

## 5. Visitor Submits Booking

```
Browser         Frontend          Backend API        MongoDB        Resend Email
   │                │                  │                 │               │
   │  POST /bookings │                  │                 │               │
   │───────────────►│  (form submit)   │                 │               │
   │                │─────────────────►│                 │               │
   │                │                  │  Check slot     │               │
   │                │                  │  availability   │               │
   │                │                  │───────────────► │               │
   │                │                  │◄─────────────── │               │
   │                │                  │  Create booking │               │
   │                │                  │───────────────► │               │
   │                │                  │◄─────────────── │               │
   │                │◄─────────────────│  201 pending    │               │
   │                │                  │                 │               │
   │                │                  │  Send admin notification        │
   │                │                  │────────────────────────────────►│
   │◄───────────────│  Show success    │                 │               │
```

---

## 6. Media Upload (Presigned URL Pattern)

```
Admin Panel          Backend API            Cloudflare R2        MongoDB
     │                    │                      │                   │
     │  POST /media/upload-url                   │                   │
     │  { filename, mimeType, size }             │                   │
     │───────────────────►│                      │                   │
     │                    │  Validate            │                   │
     │                    │  Generate storagePath │                  │
     │                    │  Create pending asset │                  │
     │                    │──────────────────────────────────────────►
     │                    │  Generate presigned PUT URL               │
     │◄───────────────────│  { uploadUrl, assetId, publicUrl }       │
     │                    │                      │                   │
     │  PUT <uploadUrl>   │                      │                   │
     │  (file bytes)      │                      │                   │
     │───────────────────────────────────────────►                   │
     │◄─────────────────────────────────────────── 200 OK           │
     │                    │                      │                   │
     │  POST /media/confirm │                    │                   │
     │  { assetId }       │                      │                   │
     │───────────────────►│                      │                   │
     │                    │  HeadObject (verify) │                   │
     │                    │─────────────────────►│                   │
     │                    │◄───────────────────── OK                 │
     │                    │  Verify magic bytes  │                   │
     │                    │  status = confirmed  │                   │
     │                    │──────────────────────────────────────────►
     │◄───────────────────│  200 MediaAsset      │                   │
```

---

## Related Documents

- [CONTAINER_ARCHITECTURE.md](CONTAINER_ARCHITECTURE.md) — System boundaries
- [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md) — Auth flows
