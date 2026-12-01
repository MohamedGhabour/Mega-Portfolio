export type Locale = 'en' | 'ar'

export type LocalizedField = {
  en: string
  ar: string
}

export type ApiResponse<T> = {
  data: T
  meta?: {
    page?: number
    limit?: number
    total?: number
  }
}

export type ApiError = {
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'

export type ContentStatus = 'draft' | 'published'
