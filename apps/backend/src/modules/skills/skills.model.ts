import mongoose, { Schema, Document } from 'mongoose'

export interface ISkillCategory extends Document {
  _id: mongoose.Types.ObjectId
  id: string
  label: { en: string; ar: string }
  skills: Array<{
    name: string
    level: number
    category: string
  }>
  order: number
}

const skillCategorySchema = new Schema<ISkillCategory>(
  {
    id: { type: String, required: true, unique: true },
    label: { en: { type: String, required: true }, ar: { type: String, required: true } },
    skills: [
      {
        name: { type: String, required: true },
        level: { type: Number, min: 0, max: 100, required: true },
        category: { type: String, required: true },
      },
    ],
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

export const SkillCategoryModel = mongoose.model<ISkillCategory>('SkillCategory', skillCategorySchema)
