import mongoose, { Schema, Document } from 'mongoose'

export interface IService extends Document {
  _id: mongoose.Types.ObjectId
  title: { en: string; ar: string }
  description: { en: string; ar: string }
  priceRange?: { en: string; ar: string }
  duration?: string
  bookingEnabled: boolean
  order: number
  createdAt: Date
  updatedAt: Date
}

const localizedSchema = new Schema(
  { en: { type: String, default: '' }, ar: { type: String, default: '' } },
  { _id: false }
)

const serviceSchema = new Schema<IService>(
  {
    title: { type: localizedSchema, required: true },
    description: { type: localizedSchema, default: { en: '', ar: '' } },
    priceRange: { type: localizedSchema },
    duration: { type: String },
    bookingEnabled: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

serviceSchema.index({ order: 1 })

export const ServiceModel = mongoose.model<IService>('Service', serviceSchema)
