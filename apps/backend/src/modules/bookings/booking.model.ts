import mongoose, { Schema, Document } from 'mongoose'

export interface IBooking extends Document {
  _id: mongoose.Types.ObjectId
  serviceId: mongoose.Types.ObjectId
  slotStart: Date
  slotEnd: Date
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed'
  visitorName: string
  visitorEmail: string
  visitorTimezone?: string
  message?: string
  adminNotes?: string
  cancelledReason?: string
  confirmedAt?: Date
  cancelledAt?: Date
  createdAt: Date
  updatedAt: Date
}

const bookingSchema = new Schema<IBooking>(
  {
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    slotStart: { type: Date, required: true, index: true },
    slotEnd: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' },
    visitorName: { type: String, required: true, trim: true, maxlength: 100 },
    visitorEmail: { type: String, required: true, lowercase: true, trim: true },
    visitorTimezone: { type: String },
    message: { type: String, maxlength: 1000 },
    adminNotes: { type: String },
    cancelledReason: { type: String },
    confirmedAt: { type: Date },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
)

bookingSchema.index({ slotStart: 1, status: 1 })
bookingSchema.index({ visitorEmail: 1 })
bookingSchema.index({ status: 1, slotStart: 1 })

export const BookingModel = mongoose.model<IBooking>('Booking', bookingSchema)
