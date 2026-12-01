import { AuditModel } from './audit.model'
import { logger } from '../../logger'

interface AuditParams {
  actorId: string
  actorEmail: string
  action: string
  resource: string
  resourceId?: string
  metadata?: Record<string, unknown>
  ipHash?: string
}

export const auditService = {
  async log(params: AuditParams): Promise<void> {
    try {
      await AuditModel.create(params)
    } catch (err) {
      logger.error({ err, params }, 'Failed to write audit log')
    }
  },

  async getLogs(page = 1, limit = 50) {
    const skip = (page - 1) * limit
    const [items, total] = await Promise.all([
      AuditModel.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AuditModel.countDocuments(),
    ])
    return { data: items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } }
  },
}
