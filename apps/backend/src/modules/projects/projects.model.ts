import mongoose, { Schema, Document } from 'mongoose'

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId
  slug: string
  title: { en: string; ar: string }
  summary: { en: string; ar: string }
  description: { en: string; ar: string }
  coverImage?: string
  images: string[]
  tags: string[]
  category: 'web' | 'mobile' | 'api' | 'design' | 'other'
  status: 'draft' | 'published' | 'archived'
  year: number
  liveUrl?: string
  githubUrl?: string
  featured: boolean
  order: number
  createdAt: Date
  updatedAt: Date
}

const localizedSchema = {
  en: { type: String, required: true, trim: true },
  ar: { type: String, required: true, trim: true },
}

const projectSchema = new Schema<IProject>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: localizedSchema,
    summary: localizedSchema,
    description: localizedSchema,
    coverImage: { type: String },
    images: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    category: { type: String, enum: ['web', 'mobile', 'api', 'design', 'other'], default: 'web' },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
    year: { type: Number, required: true },
    liveUrl: { type: String },
    githubUrl: { type: String },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
)

projectSchema.index({ slug: 1 })
projectSchema.index({ status: 1, featured: -1, order: 1 })

export const ProjectModel = mongoose.model<IProject>('Project', projectSchema)
