import mongoose, { Schema, Document } from 'mongoose'

export interface IBlogPost extends Document {
  _id: mongoose.Types.ObjectId
  slug: string
  title: { en: string; ar: string }
  excerpt: { en: string; ar: string }
  content: { en: string; ar: string }
  coverImage?: string
  tags: string[]
  status: 'draft' | 'published' | 'archived'
  featured: boolean
  readingTime: number
  publishedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const localizedField = {
  en: { type: String, required: true, trim: true },
  ar: { type: String, required: true, trim: true },
}

const blogSchema = new Schema<IBlogPost>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: localizedField,
    excerpt: localizedField,
    content: localizedField,
    coverImage: { type: String },
    tags: { type: [String], default: [] },
    status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
    featured: { type: Boolean, default: false },
    readingTime: { type: Number, default: 5 },
    publishedAt: { type: Date },
  },
  { timestamps: true }
)

blogSchema.index({ slug: 1 })
blogSchema.index({ status: 1, publishedAt: -1 })
blogSchema.index({ tags: 1 })

export const BlogPostModel = mongoose.model<IBlogPost>('BlogPost', blogSchema)
