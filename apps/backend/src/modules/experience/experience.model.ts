import mongoose, { Schema, Document } from 'mongoose'

export interface IExperience extends Document {
  _id: mongoose.Types.ObjectId
  company: { en: string; ar: string }
  role: { en: string; ar: string }
  description: { en: string; ar: string }
  technologies: string[]
  startDate: string
  endDate?: string
  companyUrl?: string
  logoUrl?: string
  order: number
  createdAt: Date
  updatedAt: Date
}

const localizedSchema = new Schema(
  { en: { type: String, default: '' }, ar: { type: String, default: '' } },
  { _id: false }
)

const experienceSchema = new Schema<IExperience>(
  {
    company: { type: localizedSchema, required: true },
    role: { type: localizedSchema, required: true },
    description: { type: localizedSchema, default: { en: '', ar: '' } },
    technologies: { type: [String], default: [] },
    startDate: { type: String, required: true },
    endDate: { type: String },
    companyUrl: { type: String },
    logoUrl: { type: String },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

experienceSchema.index({ order: 1, startDate: -1 })

export const ExperienceModel = mongoose.model<IExperience>('Experience', experienceSchema)
