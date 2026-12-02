import mongoose, { Schema, Document } from 'mongoose'

export interface IContactInquiry extends Document {
  _id: mongoose.Types.ObjectId
  name: string
  email: string
  subject: string
  message: string
  status: 'new' | 'read' | 'replied' | 'archived' | 'spam'
  ipAddress?: string
  adminNotes?: string
  createdAt: Date
  updatedAt: Date
}

const contactSchema = new Schema<IContactInquiry>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, maxlength: 2000 },
    status: { type: String, enum: ['new', 'read', 'replied', 'archived', 'spam'], default: 'new' },
    ipAddress: { type: String },
    adminNotes: { type: String },
  },
  { timestamps: true }
)

contactSchema.index({ status: 1, createdAt: -1 })

export const ContactModel = mongoose.model<IContactInquiry>('ContactInquiry', contactSchema)
