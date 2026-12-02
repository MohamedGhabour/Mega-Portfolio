import { describe, it, expect } from 'vitest'
import { validateMagicBytes, detectMimeType } from './magic-bytes'

function toBase64(bytes: number[]): string {
  return Buffer.from(bytes).toString('base64')
}

const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]
const PNG_HEADER  = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]
const WEBP_HEADER = [0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]
const GIF_HEADER  = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]
const AVIF_HEADER = [0x00, 0x00, 0x00, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]
const PHP_FAKE    = [0x3c, 0x3f, 0x70, 0x68, 0x70, 0x20, 0x65, 0x63, 0x68, 0x6f]

describe('detectMimeType', () => {
  it('detects JPEG', () => {
    expect(detectMimeType(Buffer.from(JPEG_HEADER))).toBe('image/jpeg')
  })

  it('detects PNG', () => {
    expect(detectMimeType(Buffer.from(PNG_HEADER))).toBe('image/png')
  })

  it('detects WebP', () => {
    expect(detectMimeType(Buffer.from(WEBP_HEADER))).toBe('image/webp')
  })

  it('detects GIF', () => {
    expect(detectMimeType(Buffer.from(GIF_HEADER))).toBe('image/gif')
  })

  it('detects AVIF', () => {
    expect(detectMimeType(Buffer.from(AVIF_HEADER))).toBe('image/avif')
  })

  it('returns null for PHP/unknown content', () => {
    expect(detectMimeType(Buffer.from(PHP_FAKE))).toBeNull()
  })
})

describe('validateMagicBytes', () => {
  it('accepts JPEG with correct MIME', () => {
    expect(validateMagicBytes(toBase64(JPEG_HEADER), 'image/jpeg')).toBe(true)
  })

  it('accepts PNG with correct MIME', () => {
    expect(validateMagicBytes(toBase64(PNG_HEADER), 'image/png')).toBe(true)
  })

  it('accepts WebP with correct MIME', () => {
    expect(validateMagicBytes(toBase64(WEBP_HEADER), 'image/webp')).toBe(true)
  })

  it('rejects JPEG declared as PNG', () => {
    expect(validateMagicBytes(toBase64(JPEG_HEADER), 'image/png')).toBe(false)
  })

  it('rejects PHP content regardless of declared MIME', () => {
    expect(validateMagicBytes(toBase64(PHP_FAKE), 'image/jpeg')).toBe(false)
    expect(validateMagicBytes(toBase64(PHP_FAKE), 'image/png')).toBe(false)
  })

  it('rejects invalid base64', () => {
    expect(validateMagicBytes('not-base64!!!', 'image/jpeg')).toBe(false)
  })

  it('rejects empty buffer', () => {
    expect(validateMagicBytes(toBase64([]), 'image/jpeg')).toBe(false)
  })
})
