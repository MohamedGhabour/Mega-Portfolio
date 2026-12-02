/**
 * AES-256-GCM authenticated encryption for TOTP secrets stored in MongoDB.
 *
 * Key format: 64-character lowercase hex string (32 bytes), generated with:
 *   openssl rand -hex 32
 *
 * Wire format for encrypted values:
 *   v1:<iv_hex>:<authtag_hex>:<ciphertext_hex>
 *
 *   - v1       : version prefix — allows future format migration
 *   - iv       : 12-byte (96-bit) random IV, re-generated for every encryption
 *   - authtag  : 16-byte (128-bit) GCM authentication tag — detects tampering
 *   - ciphertext: AES-256-GCM encrypted UTF-8 payload
 *
 * Legacy compatibility: values that do NOT start with "v1:" are treated as
 * plaintext base32 strings (pre-encryption records). They remain readable so
 * existing admin accounts continue to work. All new writes are encrypted.
 */

import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm' as const
const IV_BYTES = 12   // 96-bit IV — NIST recommended for AES-GCM
const TAG_BYTES = 16  // 128-bit auth tag
const KEY_HEX_LENGTH = 64 // 32 bytes × 2 hex chars per byte
const VERSION_PREFIX = 'v1:'

function parseKey(hexKey: string): Buffer {
  if (hexKey.length !== KEY_HEX_LENGTH) {
    throw new Error(
      `MFA_ENCRYPTION_KEY must be exactly ${KEY_HEX_LENGTH} hex characters (32 bytes). ` +
      `Generate with: openssl rand -hex 32`
    )
  }
  const key = Buffer.from(hexKey, 'hex')
  if (key.length !== 32) {
    throw new Error('MFA_ENCRYPTION_KEY contains non-hex characters')
  }
  return key
}

/** Encrypt a plaintext TOTP secret (base32 string). Returns a versioned ciphertext string. */
export function encryptMfaSecret(plaintext: string, hexKey: string): string {
  const key = parseKey(hexKey)
  const iv = crypto.randomBytes(IV_BYTES)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
  const ciphertextBuf = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ])
  const tag = cipher.getAuthTag()
  if (tag.length !== TAG_BYTES) {
    throw new Error('Unexpected auth tag length')
  }
  return `${VERSION_PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${ciphertextBuf.toString('hex')}`
}

/**
 * Decrypt a TOTP secret.
 *
 * - Encrypted values (starting with "v1:") are decrypted and returned.
 * - Legacy plaintext base32 values are returned as-is (backward compatibility).
 * - Throws if an encrypted value has been tampered with (GCM auth tag fails).
 */
export function decryptMfaSecret(value: string, hexKey: string): string {
  if (!value.startsWith(VERSION_PREFIX)) {
    return value  // legacy plaintext base32 — pass through unchanged
  }

  const key = parseKey(hexKey)
  const inner = value.slice(VERSION_PREFIX.length)
  const parts = inner.split(':')

  if (parts.length !== 3) {
    throw new Error('Invalid encrypted MFA secret: expected v1:<iv>:<tag>:<ciphertext>')
  }

  const [ivHex, tagHex, ctHex] = parts as [string, string, string]

  const iv = Buffer.from(ivHex, 'hex')
  const tag = Buffer.from(tagHex, 'hex')
  const ciphertext = Buffer.from(ctHex, 'hex')

  if (iv.length !== IV_BYTES) {
    throw new Error('Invalid encrypted MFA secret: wrong IV length')
  }
  if (tag.length !== TAG_BYTES) {
    throw new Error('Invalid encrypted MFA secret: wrong auth tag length')
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(tag)

  try {
    return decipher.update(ciphertext).toString('utf8') + decipher.final('utf8')
  } catch {
    throw new Error('MFA secret decryption failed — data may have been tampered with')
  }
}

/** Returns true if the stored value is an encrypted record (not legacy plaintext). */
export function isEncryptedMfaSecret(value: string): boolean {
  return value.startsWith(VERSION_PREFIX)
}
