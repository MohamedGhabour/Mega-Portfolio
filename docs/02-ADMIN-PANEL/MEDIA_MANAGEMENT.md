# Media Management

---

## Architecture

The Admin Panel never uploads files directly to Cloudflare R2. All uploads follow the **presigned URL pattern**:

```mermaid
sequenceDiagram
    participant AP as Admin Panel
    participant BE as Backend API
    participant R2 as Cloudflare R2

    AP->>BE: POST /api/v1/media/upload-url { filename, mimeType, size }
    BE->>BE: Validate file type and size
    BE->>R2: Generate presigned upload URL
    R2->>BE: Presigned URL (valid 15 minutes)
    BE->>AP: { uploadUrl, assetId, publicUrl }
    AP->>R2: PUT file bytes directly to presigned URL
    AP->>BE: POST /api/v1/media/confirm { assetId }
    BE->>BE: Verify file exists in R2, store MediaAsset record
    BE->>AP: { asset: MediaAsset }
```

**Why presigned URLs:**
- File bytes never travel through the backend server
- Reduces backend memory and bandwidth usage
- R2 enforces upload limits independently
- Backend can still validate file type/size before issuing the URL

---

## File Validation

### Client-Side (UX only — not security)

```typescript
const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml',
  'video/mp4', 'video/webm',
  'application/pdf',
]

const MAX_FILE_SIZE_MB = 10

function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `File type ${file.type} is not allowed`
  }
  if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
    return `File must be under ${MAX_FILE_SIZE_MB} MB`
  }
  return null
}
```

### Server-Side (Security enforcement)

The backend validates:
1. MIME type from the `Content-Type` header (not trusting client's claim)
2. File signature (magic bytes) after upload to R2
3. File size limit (10 MB) enforced in the presigned URL parameters

---

## MediaAsset Model

```typescript
interface MediaAsset {
  id: string
  filename: string              // original filename
  storagePath: string           // R2 object key
  publicUrl: string             // CDN-served URL
  mimeType: string
  size: number                  // bytes
  width?: number                // pixels (images only)
  height?: number               // pixels (images only)
  alt?: string                  // accessibility text
  uploadedBy: string            // admin user ID
  createdAt: string
}
```

---

## Media Library UI

The media library page shows:
- Grid view of all uploaded assets (thumbnails for images)
- Filters: type (image, video, document), date range
- Search by filename
- Upload button
- Select mode (for inserting into content forms)

### Upload Component

```typescript
// features/media/media-uploader.tsx
export function MediaUploader({ onUploadComplete }: { onUploadComplete: (asset: MediaAsset) => void }) {
  const [files, setFiles] = useState<File[]>([])
  const uploadMutation = useUploadMedia()

  const handleDrop = (accepted: File[]) => {
    const errors = accepted.map(validateFile).filter(Boolean)
    if (errors.length) {
      // show errors
      return
    }
    setFiles(accepted)
    // Start upload
    accepted.forEach((file) => uploadMutation.mutate(file))
  }

  return (
    <div
      onDrop={handleDrop}
      role="region"
      aria-label="File upload area. Drag and drop files here or click to browse."
    >
      {/* dropzone UI */}
    </div>
  )
}
```

---

## Deletion with Reference Check

Before permanently deleting a media asset, the backend checks for active references:

```
DELETE /api/v1/media/:id

Backend checks:
1. Is this asset used as a project's coverImage?
2. Is this asset used in any blog post's content (by URL)?
3. Is this asset used as an OG image for any page?

If references exist:
→ 409 Conflict with { references: [{ type: 'project', id: '...', title: '...' }] }

If no references:
→ Delete from R2 + delete MediaAsset record
→ 200 OK
```

The UI shows the conflict with links to the referencing content, so the admin can remove the references first.

---

## Media Picker Integration

Content forms use a media picker modal:

```typescript
// components/media/media-picker.tsx
interface MediaPickerProps {
  value?: MediaAsset
  onChange: (asset: MediaAsset) => void
  accept?: ('image' | 'video' | 'document')[]
}
```

The picker opens the media library in a dialog, allows selecting an existing asset or uploading a new one, and returns the selected asset.

---

## Related Documents

- [docs/03-BACKEND/MEDIA_AND_STORAGE.md](../03-BACKEND/MEDIA_AND_STORAGE.md) — Backend presigned URL generation
- [CONTENT_MANAGEMENT.md](CONTENT_MANAGEMENT.md) — Where media is used
