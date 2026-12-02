import mongoose, { Schema, Document } from 'mongoose'

export interface ISetting extends Document {
  _id: mongoose.Types.ObjectId
  key: string
  value: unknown
  updatedAt: Date
}

const settingSchema = new Schema<ISetting>(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
)

export const SettingModel = mongoose.model<ISetting>('Setting', settingSchema)
