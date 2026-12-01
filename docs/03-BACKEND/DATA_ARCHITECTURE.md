# Data Architecture

---

## MongoDB + Mongoose

MongoDB is chosen for its flexible schema, well-suited for CMS content with varying structures. See [ADR-004](../../decisions/ADR-004-mongodb-over-sql.md).

**Version:** MongoDB 7.x  
**Deployment options:**
- MongoDB Atlas (managed, recommended — includes backups, monitoring, replica set)
- Self-hosted on the Hostinger VPS (acceptable, requires manual backup configuration)

Owner must decide before Phase 3. See [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) for connection string configuration.

---

## Schema Patterns

### Standard Fields (all schemas)

```typescript
// Included in every schema via plugin or explicit definition
{
  _id: ObjectId,         // MongoDB auto-generated
  createdAt: Date,       // auto via timestamps: true
  updatedAt: Date,       // auto via timestamps: true
}
```

### Soft Delete

Entities that need recovery capability use soft delete instead of hard delete:

```typescript
{
  deletedAt: { type: Date, default: null, index: true }
}

// All queries must exclude soft-deleted documents:
ProjectModel.find({ deletedAt: null })

// Or use a Mongoose query plugin to inject this automatically
```

### Multilingual Fields

```typescript
const localizedStringSchema = new Schema({
  en: { type: String, required: true },
  ar: { type: String, default: '' },
}, { _id: false })
```

### Slugs

```typescript
{
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    match: /^[a-z0-9-]+$/,
    index: true,
  }
}
```

---

## Schema Definitions

### Project

```typescript
const projectSchema = new Schema({
  slug: { type: String, required: true, unique: true, index: true },
  title: { type: localizedStringSchema, required: true },
  summary: { type: localizedStringSchema, required: true },
  content: { type: localizedStringSchema, default: { en: '', ar: '' } },
  technologies: [{ type: String }],
  liveUrl: String,
  sourceUrl: String,
  coverImage: { type: mediaAssetEmbedSchema },
  galleryImages: [{ type: mediaAssetEmbedSchema }],
  startDate: String,
  endDate: String,
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  publishedAt: Date,
  seo: { type: seoFieldsSchema },
  deletedAt: { type: Date, default: null },
}, { timestamps: true })

projectSchema.index({ status: 1, publishedAt: -1 })
projectSchema.index({ technologies: 1 })
```

### BlogPost

```typescript
const blogPostSchema = new Schema({
  slug: { type: String, required: true, unique: true, index: true },
  title: { type: localizedStringSchema, required: true },
  summary: { type: localizedStringSchema, required: true },
  content: { type: localizedStringSchema, default: { en: '', ar: '' } },
  coverImage: mediaAssetEmbedSchema,
  tags: [String],
  readingTime: Number,
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  publishedAt: Date,
  seo: seoFieldsSchema,
  deletedAt: { type: Date, default: null },
}, { timestamps: true })

blogPostSchema.index({ status: 1, publishedAt: -1 })
blogPostSchema.index({ tags: 1 })
```

### Booking

```typescript
const bookingSchema = new Schema({
  serviceId: { type: ObjectId, ref: 'Service', required: true },
  slotStart: { type: Date, required: true, index: true },
  slotEnd: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' },
  visitorName: { type: String, required: true },
  visitorEmail: { type: String, required: true, lowercase: true },
  visitorTimezone: String,
  message: String,
  adminNotes: String,
  cancelledReason: String,
  confirmedAt: Date,
  cancelledAt: Date,
}, { timestamps: true })

bookingSchema.index({ slotStart: 1, status: 1 })
bookingSchema.index({ visitorEmail: 1 })
```

### ContactInquiry

```typescript
const contactSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['new', 'read', 'replied', 'archived', 'spam'], default: 'new' },
  ipAddress: String,
  adminNotes: String,
}, { timestamps: true })

contactSchema.index({ status: 1, createdAt: -1 })
```

### AdminUser

```typescript
const adminUserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['super_admin', 'editor'], required: true },
  mfaSecret: String,          // TOTP secret — encrypted at rest
  mfaEnrolled: { type: Boolean, default: false },
  mfaBackupCodes: [String],   // hashed backup codes
  loginAttempts: { type: Number, default: 0 },
  lockedUntil: Date,
  lastLoginAt: Date,
}, { timestamps: true })
```

---

## Indexing Strategy

| Collection | Index | Reason |
|-----------|-------|--------|
| `projects` | `{ status, publishedAt }` | List published projects sorted by date |
| `projects` | `{ slug }` | Unique slug lookup |
| `blogposts` | `{ status, publishedAt }` | List published posts |
| `blogposts` | `{ slug }` | Unique slug lookup |
| `blogposts` | `{ tags }` | Tag filtering |
| `bookings` | `{ slotStart, status }` | Availability queries |
| `bookings` | `{ visitorEmail }` | User booking history |
| `contactinquiries` | `{ status, createdAt }` | Inbox views |
| `adminusers` | `{ email }` | Login lookup |
| `mediaassets` | `{ storagePath }` | Reference lookup |
| `auditlogs` | `{ actorId, createdAt }` | Per-user audit history |

---

## Relationships

MongoDB documents use references (ObjectId) for entities that are managed independently, and embedded documents for data that only exists within the parent:

| Relationship | Pattern | Reason |
|-------------|---------|--------|
| Project → MediaAsset (cover) | Embed URL + metadata | Avoids populate call on list |
| Blog → MediaAsset (cover) | Embed URL + metadata | Same |
| Booking → Service | Reference (ObjectId) | Service can be updated independently |
| AuditLog → AdminUser | Store email snapshot | Log must be immutable even if user deleted |

**Rule:** Embed when the sub-document has no identity outside its parent. Reference when the sub-document is independently managed.

---

## Migration Strategy

Database migrations use **migrate-mongo**:

```bash
# Create a migration
npx migrate-mongo create add-project-featured-flag

# Run pending migrations
npx migrate-mongo up

# Roll back last migration
npx migrate-mongo down
```

Migrations live in `migrations/`. Every schema change that cannot be handled by Mongoose's optional field behavior requires a migration.

**Rule:** Never deploy schema changes that break existing documents. Add fields with defaults; remove fields in a separate migration after verifying code no longer uses them.

---

## Backup and Restore

### Atlas (Managed)

MongoDB Atlas automatically backs up with configurable retention (minimum 1 day on free tier, 30 days recommended). Point-in-time recovery is available on M10+ clusters.

```bash
# Manual export
mongodump --uri="mongodb+srv://..." --out=./backup-2026-12-01

# Restore
mongorestore --uri="mongodb+srv://..." ./backup-2026-12-01
```

### Self-Hosted VPS

```bash
# Scheduled backup script (run via cron)
mongodump --uri="mongodb://localhost:27017/megaportfolio" \
  --gzip \
  --archive="/backups/megaportfolio-$(date +%Y%m%d).gz"

# Keep 30 days
find /backups -name "*.gz" -mtime +30 -delete
```

See [docs/04-INFRASTRUCTURE/BACKUP_AND_RECOVERY.md](../04-INFRASTRUCTURE/BACKUP_AND_RECOVERY.md) for the production backup schedule.

---

## Data Retention

| Data | Retention |
|------|----------|
| Projects (soft-deleted) | 90 days, then hard-delete |
| Blog posts (soft-deleted) | 90 days |
| Contact inquiries (archived) | 1 year |
| Audit logs | 2 years |
| Old refresh tokens | 7 days after expiry |
| Temp MFA tokens | 5 minutes |

---

## Related Documents

- [docs/04-INFRASTRUCTURE/BACKUP_AND_RECOVERY.md](../04-INFRASTRUCTURE/BACKUP_AND_RECOVERY.md)
- [AUTHENTICATION_MODULE.md](AUTHENTICATION_MODULE.md) — Token storage
