import mongoose, { Schema, Document } from 'mongoose'

export const SITE_IMAGE_SLOTS = ['logo', 'icon', 'share', 'portrait'] as const
export type SiteImageSlot = (typeof SITE_IMAGE_SLOTS)[number]

export interface ISiteImage extends Document {
  slot: SiteImageSlot
  data: Buffer
  mimeType: string
  width: number
  height: number
  size: number
  version: number
  updatedAt: Date
}

const siteImageSchema = new Schema<ISiteImage>(
  {
    slot: { type: String, enum: SITE_IMAGE_SLOTS, required: true, unique: true, index: true },
    data: { type: Buffer, required: true },
    mimeType: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    size: { type: Number, required: true },
    version: { type: Number, required: true },
  },
  { timestamps: true }
)

export const SiteImageModel = mongoose.model<ISiteImage>('SiteImage', siteImageSchema)
