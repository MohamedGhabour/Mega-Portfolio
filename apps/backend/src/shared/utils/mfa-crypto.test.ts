import { describe, it, expect } from 'vitest'
import { encryptMfaSecret, decryptMfaSecret, isEncryptedMfaSecret } from './mfa-crypto'

// Valid 64-char hex key (32 bytes) — test fixture only, never use in production
const VALID_KEY = 'a'.repeat(64)  // 64 × 'a' = valid hex
const ANOTHER_KEY = 'b'.repeat(64)
const EXAMPLE_SECRET = 'JBSWY3DPEHPK3PXP'  // typical base32 TOTP secret

describe('encryptMfaSecret', () => {
  it('returns a versioned ciphertext string', () => {
    const result = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    expect(result).toMatch(/^v1:[0-9a-f]+:[0-9a-f]+:[0-9a-f]+$/)
  })

  it('produces different ciphertext on each call (random IV)', () => {
    const r1 = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    const r2 = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    expect(r1).not.toBe(r2)
  })

  it('throws when key is too short', () => {
    expect(() => encryptMfaSecret(EXAMPLE_SECRET, 'short')).toThrow('MFA_ENCRYPTION_KEY must be exactly')
  })

  it('throws when key is too long', () => {
    expect(() => encryptMfaSecret(EXAMPLE_SECRET, 'a'.repeat(65))).toThrow('MFA_ENCRYPTION_KEY must be exactly')
  })

  it('throws when key is 64 chars but contains non-hex characters', () => {
    const invalidKey = 'z'.repeat(64)  // 'z' is not valid hex
    expect(() => encryptMfaSecret(EXAMPLE_SECRET, invalidKey)).toThrow()
  })
})

describe('decryptMfaSecret — encrypted values', () => {
  it('round-trips: decrypt(encrypt(secret)) === secret', () => {
    const encrypted = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    expect(decryptMfaSecret(encrypted, VALID_KEY)).toBe(EXAMPLE_SECRET)
  })

  it('round-trips with an empty string', () => {
    const encrypted = encryptMfaSecret('', VALID_KEY)
    expect(decryptMfaSecret(encrypted, VALID_KEY)).toBe('')
  })

  it('round-trips with a long secret', () => {
    const longSecret = 'A'.repeat(200)
    const encrypted = encryptMfaSecret(longSecret, VALID_KEY)
    expect(decryptMfaSecret(encrypted, VALID_KEY)).toBe(longSecret)
  })

  it('throws when decrypted with the wrong key (auth tag fails)', () => {
    const encrypted = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    expect(() => decryptMfaSecret(encrypted, ANOTHER_KEY)).toThrow('decryption failed')
  })

  it('throws when ciphertext is tampered with', () => {
    const encrypted = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    // Flip last character of the ciphertext portion
    const tampered = encrypted.slice(0, -1) + (encrypted.endsWith('0') ? '1' : '0')
    expect(() => decryptMfaSecret(tampered, VALID_KEY)).toThrow()
  })

  it('throws when format is missing a segment', () => {
    expect(() => decryptMfaSecret('v1:aabb:ccdd', VALID_KEY)).toThrow('Invalid encrypted MFA secret')
  })

  it('throws when IV segment has wrong length', () => {
    const encrypted = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    const parts = encrypted.split(':')
    // parts[0] = 'v1', parts[1] = iv, parts[2] = tag, parts[3] = ct
    parts[1] = '00'  // too short — only 1 byte
    expect(() => decryptMfaSecret(parts.join(':'), VALID_KEY)).toThrow('wrong IV length')
  })

  it('throws when key is wrong length during decryption', () => {
    const encrypted = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    expect(() => decryptMfaSecret(encrypted, 'short')).toThrow('MFA_ENCRYPTION_KEY must be exactly')
  })
})

describe('decryptMfaSecret — legacy plaintext passthrough', () => {
  it('returns plaintext base32 strings unchanged (no v1: prefix)', () => {
    expect(decryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)).toBe(EXAMPLE_SECRET)
  })

  it('returns any non-prefixed string unchanged', () => {
    expect(decryptMfaSecret('SOMEBASE32SECRET', VALID_KEY)).toBe('SOMEBASE32SECRET')
  })

  it('does not throw on legacy values regardless of key', () => {
    expect(() => decryptMfaSecret('LEGACYSECRET', 'any-string')).not.toThrow()
  })
})

describe('isEncryptedMfaSecret', () => {
  it('returns true for encrypted values', () => {
    const encrypted = encryptMfaSecret(EXAMPLE_SECRET, VALID_KEY)
    expect(isEncryptedMfaSecret(encrypted)).toBe(true)
  })

  it('returns false for legacy plaintext values', () => {
    expect(isEncryptedMfaSecret(EXAMPLE_SECRET)).toBe(false)
  })

  it('returns false for empty string', () => {
    expect(isEncryptedMfaSecret('')).toBe(false)
  })
})
