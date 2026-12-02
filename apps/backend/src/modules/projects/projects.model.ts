import mongoose, { Schema, Document } from 'mongoose'

const localizedSchema = new Schema(
  { en: { type: String, default: '' }, ar: { type: String, default: '' } },
  { _id: false }
)

const mediaAssetEmbedSchema = new Schema(
  {
    id: String,
    url: { type: String, required: true },
    alt: { type: String, default: '' },
    mimeType: String,
  },
  { _id: false }
)

const seoSchema = new Schema(
  {
    title: localizedSchema,
    description: localizedSchema,
    ogImage: mediaAssetEmbedSchema,
  },
  { _id: false }
)

export interface IProject extends Document {
  _id: mongoose.Types.ObjectId
  slug: string
  title: { en: string; ar: string }
  summary: { en: string; ar: string }
  content: { en: string; ar: string }
  technologies: string[]
  liveUrl?: string
  sourceUrl?: string
  coverImage?: { id?: string; url: string; alt: string; mimeType?: string }
  galleryImages: Array<{ id?: string; url: string; alt: string; mimeType?: string }>
  startDate?: string
  endDate?: string
  status: 'draft' | 'published'
  publishedAt?: Date
  seo?: { title?: { en: string; ar: string }; description?: { en: string; ar: string } }
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const projectSchema = new Schema<IProject>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: localizedSchema, required: true },
    summary: { type: localizedSchema, required: true },
    content: { type: localizedSchema, default: { en: '', ar: '' } },
    technologies: { type: [String], default: [] },
    liveUrl: { type: String },
    sourceUrl: { type: String },
    coverImage: { type: mediaAssetEmbedSchema },
    galleryImages: { type: [mediaAssetEmbedSchema], default: [] },
    startDate: { type: String },
    endDate: { type: String },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    publishedAt: { type: Date },
    seo: { type: seoSchema },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

projectSchema.index({ slug: 1 })
projectSchema.index({ status: 1, publishedAt: -1 })
projectSchema.index({ technologies: 1 })
projectSchema.index({ deletedAt: 1 })

export const ProjectModel = mongoose.model<IProject>('Project', projectSchema)
