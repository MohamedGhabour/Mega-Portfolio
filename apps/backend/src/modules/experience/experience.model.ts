import mongoose, { Schema, Document } from 'mongoose'

export interface IExperience extends Document {
  _id: mongoose.Types.ObjectId
  company: { en: string; ar: string }
  role: { en: string; ar: string }
  description: { en: string; ar: string }
  highlights: { en: string[]; ar: string[] }
  startDate: string
  endDate?: string
  current: boolean
  type: 'full-time' | 'contract' | 'freelance' | 'internship'
  location: { en: string; ar: string }
  remote: boolean
  order: number
}

const experienceSchema = new Schema<IExperience>(
  {
    company: { en: { type: String, required: true }, ar: { type: String, required: true } },
    role: { en: { type: String, required: true }, ar: { type: String, required: true } },
    description: { en: { type: String, required: true }, ar: { type: String, required: true } },
    highlights: {
      en: { type: [String], default: [] },
      ar: { type: [String], default: [] },
    },
    startDate: { type: String, required: true },
    endDate: { type: String },
    current: { type: Boolean, default: false },
    type: { type: String, enum: ['full-time', 'contract', 'freelance', 'internship'], required: true },
    location: { en: { type: String, required: true }, ar: { type: String, required: true } },
    remote: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

experienceSchema.index({ order: 1, startDate: -1 })

export const ExperienceModel = mongoose.model<IExperience>('Experience', experienceSchema)
