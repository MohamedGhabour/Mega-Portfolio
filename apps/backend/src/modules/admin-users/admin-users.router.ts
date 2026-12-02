import { Router } from 'express'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { UserModel } from '../users/users.model'
import { NotFoundError, ConflictError } from '../../shared/errors/app-error'

const createAdminSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2).max(100),
  role: z.enum(['super_admin', 'editor']),
})

const updateAdminSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  role: z.enum(['super_admin', 'editor']).optional(),
})

export const adminUsersRouter: ReturnType<typeof Router> = Router()

adminUsersRouter.get('/', async (_req, res, next) => {
  try {
    const users = await UserModel.find({ role: { $in: ['super_admin', 'editor'] } })
      .select('-passwordHash -mfaSecret -mfaBackupCodes -passwordResetToken -passwordResetExpires')
      .lean()
    res.json({ data: users })
  } catch (err) { next(err) }
})

adminUsersRouter.post('/', async (req, res, next) => {
  try {
    const dto = createAdminSchema.parse(req.body)
    const existing = await UserModel.findOne({ email: dto.email })
    if (existing) throw new ConflictError('Email already in use')

    const passwordHash = await bcrypt.hash(dto.password, 12)
    const user = await UserModel.create({
      email: dto.email,
      name: dto.name,
      role: dto.role,
      passwordHash,
    })

    const { passwordHash: _, ...userObj } = user.toObject() as typeof user & { passwordHash?: string }
    void _
    res.status(201).json({ data: userObj })
  } catch (err) { next(err) }
})

adminUsersRouter.put('/:id', async (req, res, next) => {
  try {
    const dto = updateAdminSchema.parse(req.body)
    const user = await UserModel.findByIdAndUpdate(
      String(req.params['id']),
      { $set: dto },
      { new: true }
    ).select('-passwordHash -mfaSecret -mfaBackupCodes')
    if (!user) throw new NotFoundError('User')
    res.json({ data: user })
  } catch (err) { next(err) }
})

adminUsersRouter.delete('/:id', async (req, res, next) => {
  try {
    const result = await UserModel.deleteOne({
      _id: String(req.params['id']),
      role: { $in: ['super_admin', 'editor'] },
    })
    if (result.deletedCount === 0) throw new NotFoundError('User')
    res.status(204).end()
  } catch (err) { next(err) }
})
