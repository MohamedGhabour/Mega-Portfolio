# Media and Storage

---

## Overview

Media files are stored in **Cloudflare R2** (S3-compatible object storage). The backend never handles file bytes directly — it issues presigned URLs that allow the Admin Panel to upload directly to R2, and the CDN serves files to end users.

---

## Presigned Upload Flow

```
Admin Panel                    Backend                        R2 / CDN
     |                            |                              |
     | POST /media/upload-url     |                              |
     | { filename, mimeType,      |                              |
     |   size }                   |                              |
     |--------------------------> |                              |
     |                            | Validate (type, size)        |
     |                            | Generate storagePath         |
     |                            | Create pending MediaAsset    |
     |                            | Generate presigned PUT URL   |
     |                            |----------------------------> |
     |                            | <--- presigned PUT URL ---   |
     | <--- { uploadUrl,          |                              |
     |        assetId,            |                              |
     |        publicUrl } ---     |                              |
     |                            |                              |
     | PUT <uploadUrl>            |                              |
     | (file bytes, Content-Type) |                              |
     |--------------------------------------------> R2          |
     |                            |                              |
     | POST /media/confirm        |                              |
     | { assetId }                |                              |
     |--------------------------> |                              |
     |                            | Verify upload in R2          |
     |                            | Verify MIME via magic bytes  |
     |                            | Update MediaAsset status     |
     | <--- MediaAsset ---        |                              |
```

---

## R2 Configuration

```typescript
// infrastructure/storage/r2.client.ts
import { S3Client } from '@aws-sdk/client-s3'

export const r2Client = new S3Client({
  region: 'auto',
  endpoint: process.env.R2_ENDPOINT,  // https://<account-id>.r2.cloudflarestorage.com
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
})

export const R2_BUCKET = process.env.R2_BUCKET_NAME
export const CDN_BASE_URL = process.env.CDN_BASE_URL  // https://cdn.mohamed-ghabour.info
```

---

## Storage Path Generation

```typescript
// infrastructure/storage/path.ts
import { v4 as uuid } from 'uuid'
import path from 'path'

export function generateStoragePath(filename: string, mimeType: string): string {
  const ext = path.extname(filename).toLowerCase()
  const id = uuid()
  const folder = mimeType.startsWith('image/') ? 'images'
    : mimeType.startsWith('video/') ? 'videos'
    : 'documents'
  return `${folder}/${id}${ext}`
}
```

Paths are UUIDs to prevent guessing. No user-controlled path segments ever reach R2.

---

## Presigned URL Generation

```typescript
import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

export async function generateUploadUrl(
  storagePath: string,
  mimeType: string,
  size: number,
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: R2_BUCKET,
    Key: storagePath,
    ContentType: mimeType,
    ContentLength: size,
  })

  return getSignedUrl(r2Client, command, {
    expiresIn: 300,  // 5 minutes — Admin Panel must upload within this window
  })
}
```

---

## MediaAsset Model

```typescript
// modules/media/media.model.ts
const mediaAssetSchema = new Schema({
  storagePath: { type: String, required: true, unique: true },
  publicUrl: { type: String, required: true },
  filename: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },   // bytes
  width: Number,                            // images only
  height: Number,                           // images only
  alt: { type: localizedStringSchema, default: { en: '', ar: '' } },
  uploadedBy: { type: ObjectId, ref: 'AdminUser', required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'failed'],
    default: 'pending',
  },
}, { timestamps: true })

mediaAssetSchema.index({ status: 1, createdAt: -1 })
mediaAssetSchema.index({ mimeType: 1 })
```

A `pending` asset means the Admin Panel has a presigned URL but hasn't confirmed the upload yet. A cleanup job removes `pending` assets older than 1 hour.

---

## Upload Confirmation

After the Admin Panel uploads to R2 directly, it calls `POST /api/v1/media/confirm`:

```typescript
export async function confirmUpload(assetId: string, adminUserId: string): Promise<MediaAsset> {
  const asset = await MediaAssetModel.findOne({
    _id: assetId,
    uploadedBy: adminUserId,
    status: 'pending',
  })
  if (!asset) throw new NotFoundError('Pending upload not found')

  // Verify file exists in R2
  const headResult = await r2Client.send(
    new HeadObjectCommand({ Bucket: R2_BUCKET, Key: asset.storagePath })
  )

  // Verify actual size matches declared size
  if (headResult.ContentLength !== asset.size) {
    await r2Client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: asset.storagePath }))
    asset.status = 'failed'
    await asset.save()
    throw new ValidationError('Uploaded file size does not match declared size')
  }

  // Verify MIME type via magic bytes
  const rangeResult = await r2Client.send(
    new GetObjectCommand({ Bucket: R2_BUCKET, Key: asset.storagePath, Range: 'bytes=0-4095' })
  )
  const buffer = Buffer.from(await rangeResult.Body.transformToByteArray())
  const { fileTypeFromBuffer } = await import('file-type')
  const detected = await fileTypeFromBuffer(buffer)

  if (!ALLOWED_MIME_TYPES.includes(detected?.mime ?? '')) {
    await r2Client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: asset.storagePath }))
    asset.status = 'failed'
    await asset.save()
    throw new ValidationError('Actual file type does not match declared MIME type')
  }

  asset.status = 'confirmed'
  await asset.save()
  return asset
}
```

---

## CDN Delivery

Cloudflare R2 is connected to a custom domain with Cloudflare CDN in front:

```
CDN_BASE_URL = https://cdn.mohamed-ghabour.info
storagePath  = images/abc123.jpg

publicUrl    = https://cdn.mohamed-ghabour.info/images/abc123.jpg
```

The public URL is computed at upload time and stored in the `MediaAsset` document. Files are served from R2 via the CDN — never directly from the backend.

---

## Asset Deletion

Before deleting an asset, the backend checks for references:

```typescript
export async function deleteMediaAsset(assetId: string): Promise<void> {
  const asset = await MediaAssetModel.findById(assetId)
  if (!asset) throw new NotFoundError('Asset not found')

  // Check all content types for references
  const references = await findAssetReferences(asset.publicUrl)

  if (references.length > 0) {
    throw new ConflictError('Asset is in use', { references })
  }

  // Delete from R2
  await r2Client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: asset.storagePath }))

  // Delete from DB
  await MediaAssetModel.findByIdAndDelete(assetId)
}

async function findAssetReferences(publicUrl: string): Promise<string[]> {
  const refs: string[] = []

  const project = await ProjectModel.findOne({
    $or: [
      { 'coverImage.url': publicUrl },
      { 'galleryImages.url': publicUrl },
    ],
    deletedAt: null,
  })
  if (project) refs.push(`Project: ${project.title.en}`)

  const blog = await BlogPostModel.findOne({
    'coverImage.url': publicUrl,
    deletedAt: null,
  })
  if (blog) refs.push(`Blog post: ${blog.title.en}`)

  return refs
}
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `R2_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
| `R2_ACCESS_KEY_ID` | R2 API token key ID |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_BUCKET_NAME` | R2 bucket name |
| `CDN_BASE_URL` | Public CDN base URL for asset delivery |

See [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) for the complete `.env.example`.

---

## Related Documents

- [SECURITY_CONTROLS.md](SECURITY_CONTROLS.md) — File validation pipeline
- [docs/02-ADMIN-PANEL/MEDIA_MANAGEMENT.md](../02-ADMIN-PANEL/MEDIA_MANAGEMENT.md) — Admin Panel media UI
