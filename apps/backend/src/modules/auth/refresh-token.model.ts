import mongoose, { Schema, Document } from 'mongoose'
import crypto from 'crypto'

export interface IRefreshToken extends Document {
  _id: mongoose.Types.ObjectId
  tokenHash: string
  userId: mongoose.Types.ObjectId
  role: string
  expiresAt: Date
  revokedAt?: Date
  lastUsedAt: Date
  createdAt: Date
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    tokenHash: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    role: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: true },
    revokedAt: { type: Date },
    lastUsedAt: { type: Date, required: true },
  },
  { timestamps: true }
)

refreshTokenSchema.index({ userId: 1, revokedAt: 1 })
// TTL: auto-delete tokens 1 day after they expire
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 86400 })
// TTL: auto-delete revoked tokens 30 days after revocation
refreshTokenSchema.index({ revokedAt: 1 }, { expireAfterSeconds: 30 * 86400, sparse: true })

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export const RefreshTokenModel = mongoose.model<IRefreshToken>('RefreshToken', refreshTokenSchema)
