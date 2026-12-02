export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'

export interface IBooking {
  id: string
  serviceId: string
  slotStart: string
  slotEnd: string
  status: BookingStatus
  visitorName: string
  visitorEmail: string
  visitorTimezone: string
  message?: string
  adminNotes?: string
  cancelledReason?: string
  confirmedAt?: string
  cancelledAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateBookingDTO {
  serviceId: string
  slotStart: string
  slotEnd: string
  visitorName: string
  visitorEmail: string
  visitorTimezone: string
  message?: string
}
