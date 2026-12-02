import mongoose, { Schema, Document } from 'mongoose'

export interface ISkill extends Document {
  _id: mongoose.Types.ObjectId
  name: { en: string; ar: string }
  category: { en: string; ar: string }
  proficiency: 1 | 2 | 3 | 4 | 5
  iconUrl?: string
  yearsOfExperience?: number
  order: number
  createdAt: Date
  updatedAt: Date
}

const localizedSchema = new Schema(
  { en: { type: String, default: '' }, ar: { type: String, default: '' } },
  { _id: false }
)

const skillSchema = new Schema<ISkill>(
  {
    name: { type: localizedSchema, required: true },
    category: { type: localizedSchema, required: true },
    proficiency: { type: Number, enum: [1, 2, 3, 4, 5], required: true, default: 3 },
    iconUrl: { type: String },
    yearsOfExperience: { type: Number },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

skillSchema.index({ order: 1 })

export const SkillModel = mongoose.model<ISkill>('Skill', skillSchema)
