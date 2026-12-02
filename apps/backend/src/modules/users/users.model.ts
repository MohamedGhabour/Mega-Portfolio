import mongoose, { Schema, Document } from 'mongoose'

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId
  email: string
  name: string
  image?: string
  role: 'visitor' | 'super_admin' | 'editor'
  googleId?: string
  // Admin-only fields
  passwordHash?: string
  mfaSecret?: string
  mfaEnrolled: boolean
  mfaEnabled: boolean
  mfaBackupCodes: string[]
  loginAttempts: number
  lockedUntil?: Date
  lastLoginAt?: Date
  passwordResetToken?: string
  passwordResetExpires?: Date
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    image: { type: String },
    role: { type: String, enum: ['visitor', 'super_admin', 'editor'], default: 'visitor' },
    googleId: { type: String, sparse: true },
    passwordHash: { type: String, select: false },
    mfaSecret: { type: String, select: false },
    mfaEnrolled: { type: Boolean, default: false },
    mfaEnabled: { type: Boolean, default: false },
    mfaBackupCodes: { type: [String], select: false, default: [] },
    loginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date },
    lastLoginAt: { type: Date },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
  },
  { timestamps: true }
)

userSchema.index({ email: 1 })
userSchema.index({ googleId: 1 }, { sparse: true })

export const UserModel = mongoose.model<IUser>('User', userSchema)
