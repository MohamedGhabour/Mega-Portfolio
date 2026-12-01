import mongoose, { Schema, Document } from 'mongoose'

export interface IAuditLog extends Document {
  _id: mongoose.Types.ObjectId
  actorId: string
  actorEmail: string
  action: string
  resource: string
  resourceId?: string
  metadata?: Record<string, unknown>
  ipHash?: string
  createdAt: Date
}

const auditSchema = new Schema<IAuditLog>(
  {
    actorId: { type: String, required: true },
    actorEmail: { type: String, required: true },
    action: { type: String, required: true },
    resource: { type: String, required: true },
    resourceId: { type: String },
    metadata: { type: Schema.Types.Mixed },
    ipHash: { type: String },
  },
  { timestamps: true, versionKey: false }
)

auditSchema.index({ actorId: 1, createdAt: -1 })
auditSchema.index({ action: 1, resource: 1 })

export const AuditModel = mongoose.model<IAuditLog>('AuditLog', auditSchema)
