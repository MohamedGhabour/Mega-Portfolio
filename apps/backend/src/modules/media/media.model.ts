import mongoose, { Schema, Document } from 'mongoose'

export interface IMediaAsset extends Document {
  _id: mongoose.Types.ObjectId
  key: string
  filename: string
  mimeType: string
  size: number
  url: string
  uploadedBy?: mongoose.Types.ObjectId
  confirmedAt?: Date
  deletedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const mediaAssetSchema = new Schema<IMediaAsset>(
  {
    key: { type: String, required: true, unique: true, index: true },
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    confirmedAt: { type: Date },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
)

mediaAssetSchema.index({ deletedAt: 1 })
mediaAssetSchema.index({ uploadedBy: 1 })

export const MediaAssetModel = mongoose.model<IMediaAsset>('MediaAsset', mediaAssetSchema)
