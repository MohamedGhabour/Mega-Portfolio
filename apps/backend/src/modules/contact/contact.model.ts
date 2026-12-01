import mongoose, { Schema, Document } from 'mongoose'

export interface IContactInquiry extends Document {
  _id: mongoose.Types.ObjectId
  name: string
  email: string
  subject: string
  message: string
  serviceId?: string
  status: 'new' | 'read' | 'replied' | 'archived'
  ipHash: string
  createdAt: Date
  updatedAt: Date
}

const contactSchema = new Schema<IContactInquiry>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    serviceId: { type: String },
    status: { type: String, enum: ['new', 'read', 'replied', 'archived'], default: 'new' },
    ipHash: { type: String, required: true },
  },
  { timestamps: true }
)

contactSchema.index({ status: 1, createdAt: -1 })

export const ContactModel = mongoose.model<IContactInquiry>('ContactInquiry', contactSchema)
