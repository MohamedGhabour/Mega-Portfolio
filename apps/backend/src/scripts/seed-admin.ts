/**
 * One-time script to provision the initial super_admin account.
 *
 * Usage:
 *   MONGODB_URI=... ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... \
 *   npx tsx src/scripts/seed-admin.ts
 *
 * The script is idempotent: if an account with ADMIN_EMAIL already exists
 * it exits without modifying it. Run once per environment.
 *
 * Required env vars:
 *   MONGODB_URI       - MongoDB connection string
 *   ADMIN_EMAIL       - Email address for the super_admin account
 *   ADMIN_PASSWORD    - Password (min 12 chars)
 *   ADMIN_NAME        - Display name
 */

import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const MONGODB_URI = process.env['MONGODB_URI']
const ADMIN_EMAIL = process.env['ADMIN_EMAIL']
const ADMIN_PASSWORD = process.env['ADMIN_PASSWORD']
const ADMIN_NAME = process.env['ADMIN_NAME'] ?? 'Administrator'

function abort(msg: string): never {
  console.error(`[seed-admin] ERROR: ${msg}`)
  process.exit(1)
}

if (!MONGODB_URI) abort('MONGODB_URI is required')
if (!ADMIN_EMAIL) abort('ADMIN_EMAIL is required')
if (!ADMIN_PASSWORD) abort('ADMIN_PASSWORD is required')
if (ADMIN_PASSWORD.length < 12) abort('ADMIN_PASSWORD must be at least 12 characters')

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true },
  role: { type: String, default: 'super_admin' },
  passwordHash: { type: String },
  mfaEnrolled: { type: Boolean, default: false },
  mfaEnabled: { type: Boolean, default: false },
  mfaBackupCodes: { type: [String], default: [] },
  loginAttempts: { type: Number, default: 0 },
}, { timestamps: true })

const UserModel = mongoose.model('User', userSchema)

async function run(): Promise<void> {
  console.info('[seed-admin] Connecting to MongoDB…')
  await mongoose.connect(MONGODB_URI as string)

  const existing = await UserModel.findOne({ email: (ADMIN_EMAIL as string).toLowerCase() })
  if (existing) {
    console.info(`[seed-admin] Account already exists for ${ADMIN_EMAIL} — no changes made.`)
    await mongoose.disconnect()
    return
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD as string, 12)
  await UserModel.create({
    email: ADMIN_EMAIL,
    name: ADMIN_NAME,
    role: 'super_admin',
    passwordHash,
    mfaEnrolled: false,
    mfaEnabled: false,
  })

  console.info(`[seed-admin] ✓ Created super_admin: ${ADMIN_EMAIL}`)
  console.info('[seed-admin] Next step: log in and enroll MFA from the admin panel.')
  await mongoose.disconnect()
}

run().catch((err: unknown) => {
  console.error('[seed-admin] Fatal error:', err)
  process.exit(1)
})
