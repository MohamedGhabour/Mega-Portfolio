import mongoose, { Schema, Document } from 'mongoose'

export interface IService extends Document {
  _id: mongoose.Types.ObjectId
  serviceId: string
  title: { en: string; ar: string }
  description: { en: string; ar: string }
  features: { en: string[]; ar: string[] }
  startingPrice: number
  currency: string
  deliveryDays: number
  popular: boolean
  active: boolean
  order: number
}

const serviceSchema = new Schema<IService>(
  {
    serviceId: { type: String, required: true, unique: true },
    title: { en: { type: String, required: true }, ar: { type: String, required: true } },
    description: { en: { type: String, required: true }, ar: { type: String, required: true } },
    features: {
      en: { type: [String], default: [] },
      ar: { type: [String], default: [] },
    },
    startingPrice: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    deliveryDays: { type: Number, required: true },
    popular: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

export const ServiceModel = mongoose.model<IService>('Service', serviceSchema)
