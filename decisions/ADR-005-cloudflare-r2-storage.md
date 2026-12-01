# ADR-005: Cloudflare R2 for Media Storage

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The portfolio needs to store and serve media files (project screenshots, blog cover images, profile photos). These files must be served fast globally and stored durably.

Options considered:
1. **Cloudflare R2** — S3-compatible object storage with no egress fees
2. **AWS S3 + CloudFront** — industry standard
3. **DigitalOcean Spaces** — S3-compatible, simpler pricing
4. **Backblaze B2** — cheap storage, CDN via Cloudflare
5. **Self-hosted on VPS** — files stored on the Hostinger VPS

---

## Decision

Use **Cloudflare R2** for media storage, served through **Cloudflare CDN** via a custom domain.

---

## Rationale

**Key factor: zero egress fees**

AWS S3 charges for data transfer out of S3. For a portfolio site serving images, this cost scales with traffic. Cloudflare R2 has no egress fees — files served through Cloudflare's network do not incur data transfer charges.

**Additional factors:**
- R2 is S3-compatible — same `@aws-sdk/client-s3` SDK, same presigned URL API
- The domain is already on Cloudflare — using R2 adds zero additional DNS complexity
- Cloudflare's CDN provides global distribution with low latency
- R2 storage pricing is competitive with S3 Standard

**Against AWS S3 + CloudFront:**
- Two services to configure (S3 + CloudFront)
- Egress fees for image delivery
- Requires AWS account in addition to existing Cloudflare account

**Against self-hosted VPS storage:**
- Hostinger VPS has limited disk space and bandwidth
- No automatic redundancy (RAID, replication)
- Serving images through the Express backend would consume backend resources
- Not globally distributed

---

## Consequences

- The backend uses `@aws-sdk/client-s3` configured with the R2 endpoint and credentials
- Media files are served from `cdn.mohamed-ghabour.info` (Cloudflare R2 custom domain)
- Presigned URLs use a 5-minute expiry — the Admin Panel must upload within this window
- After upload, the backend verifies the MIME type via magic bytes before confirming the asset
- R2 does not support automatic image resizing — if needed in the future, Cloudflare Images or imgix would be added
