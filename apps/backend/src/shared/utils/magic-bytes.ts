const SIGNATURES: Array<{ mimeType: string; bytes: number[]; offset?: number }> = [
  { mimeType: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mimeType: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mimeType: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] },
  { mimeType: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46], offset: 0 },
  { mimeType: 'image/avif', bytes: [0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66], offset: 4 },
  { mimeType: 'image/avif', bytes: [0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x73], offset: 4 },
  { mimeType: 'video/mp4', bytes: [0x66, 0x74, 0x79, 0x70], offset: 4 },
  { mimeType: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] },
]

export function detectMimeType(header: Buffer): string | null {
  for (const sig of SIGNATURES) {
    const off = sig.offset ?? 0
    if (header.length < off + sig.bytes.length) continue
    const matches = sig.bytes.every((b, i) => header[off + i] === b)
    if (matches) return sig.mimeType
  }
  return null
}

export function validateMagicBytes(base64Header: string, declaredMimeType: string): boolean {
  let buf: Buffer
  try {
    buf = Buffer.from(base64Header, 'base64')
  } catch {
    return false
  }

  const detected = detectMimeType(buf)
  if (!detected) return false

  if (detected === 'image/webp') {
    // WebP: bytes 8–11 must be "WEBP"
    if (buf.length < 12) return false
    const webp = buf.slice(8, 12).toString('ascii')
    if (webp !== 'WEBP') return false
    return declaredMimeType === 'image/webp'
  }

  return detected === declaredMimeType
}
