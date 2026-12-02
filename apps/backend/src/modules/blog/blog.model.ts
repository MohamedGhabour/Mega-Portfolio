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

export interface IBlogPost extends Document {
  _id: mongoose.Types.ObjectId
  slug: string
  title: { en: string; ar: string }
  summary: { en: string; ar: string }
  content: { en: string; ar: string }
  coverImage?: { id?: string; url: string; alt: string; mimeType?: string }
  tags: string[]
  readingTime?: number
  status: 'draft' | 'published'
  publishedAt?: Date
  seo?: { title?: { en: string; ar: string }; description?: { en: string; ar: string } }
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const blogSchema = new Schema<IBlogPost>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: localizedSchema, required: true },
    summary: { type: localizedSchema, default: { en: '', ar: '' } },
    content: { type: localizedSchema, default: { en: '', ar: '' } },
    coverImage: { type: mediaAssetEmbedSchema },
    tags: { type: [String], default: [] },
    readingTime: { type: Number },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    publishedAt: { type: Date },
    seo: {
      type: new Schema(
        { title: localizedSchema, description: localizedSchema },
        { _id: false }
      ),
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

blogSchema.index({ slug: 1 })
blogSchema.index({ status: 1, publishedAt: -1 })
blogSchema.index({ tags: 1 })
blogSchema.index({ deletedAt: 1 })

export const BlogPostModel = mongoose.model<IBlogPost>('BlogPost', blogSchema)
