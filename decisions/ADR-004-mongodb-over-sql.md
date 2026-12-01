# ADR-004: MongoDB over Relational SQL

**Status:** Accepted  
**Date:** 2026-12-01

---

## Context

The backend needs a database to store portfolio content, user data, bookings, and audit logs. The content schema is CMS-like with multilingual fields, varying structures per content type, and rich nested content.

Options considered:
1. **MongoDB (Mongoose)** — document database
2. **PostgreSQL (Prisma or TypeORM)** — relational database
3. **SQLite** — embedded relational database
4. **Supabase (hosted PostgreSQL)** — managed Postgres with real-time and auth

---

## Decision

Use **MongoDB 7.x with Mongoose**.

---

## Rationale

**Key factor: multilingual content schema**

The portfolio stores content in both English and Arabic. With a relational database, there are three common approaches to multilingual content:
1. Separate columns per locale (`title_en`, `title_ar`) — brittle, every new locale requires a migration
2. Separate translation table (`content_translations`) — adds joins to every content query
3. JSON column — works but loses relational benefits

MongoDB's document model handles this naturally:

```json
{ "title": { "en": "My Project", "ar": "مشروعي" } }
```

No joins, no extra tables, no migrations when adding a locale.

**Additional factors for MongoDB:**
- Portfolio content (projects, blog posts) has a naturally document-shaped structure — varying fields, nested arrays (images, technologies)
- CMS-like data maps better to documents than rows
- Schema flexibility lets content types evolve without ALTER TABLE migrations
- The booking and contact schemas are simple enough that relational modeling provides no advantage

**Against PostgreSQL:**
- Multilingual schema is awkward in relational tables
- For a CMS, JSONB columns in Postgres end up replicating MongoDB's document model anyway
- Prisma or TypeORM adds abstraction complexity without benefit for this use case

**Against SQLite:**
- Not suitable for production multi-process deployment (file locking)
- Poor support for the multilingual pattern

**Against Supabase:**
- Vendor lock-in concern
- Self-hosted MongoDB is cheaper than a Supabase production plan at comparable data volumes

---

## Consequences

- MongoDB does not enforce foreign key constraints — referential integrity is maintained by application logic
- NoSQL injection is possible if inputs are not validated (mitigated by Zod + `mongoose.set('sanitizeFilter', true)`)
- The team must understand Mongoose's schema/model pattern and the soft delete convention
- Atlas (managed) is recommended for production to get automatic backups and monitoring without self-hosting
