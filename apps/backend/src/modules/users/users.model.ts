import mongoose, { Schema, Document } from 'mongoose'

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId
  email: string
  name: string
  image?: string
  role: 'visitor' | 'super_admin'
  googleId?: string
  // Admin-only fields
  passwordHash?: string
  mfaSecret?: string
  mfaEnabled: boolean
  mfaBackupCodes: string[]
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    image: { type: String },
    role: { type: String, enum: ['visitor', 'super_admin'], default: 'visitor' },
    googleId: { type: String, sparse: true, unique: true },
    passwordHash: { type: String, select: false },
    mfaSecret: { type: String, select: false },
    mfaEnabled: { type: Boolean, default: false },
    mfaBackupCodes: { type: [String], select: false, default: [] },
  },
  { timestamps: true }
)

userSchema.index({ email: 1 })
userSchema.index({ googleId: 1 }, { sparse: true })

export const UserModel = mongoose.model<IUser>('User', userSchema)
