export type ContactStatus = 'unread' | 'read' | 'replied' | 'spam'

export interface IContact {
  id: string
  name: string
  email: string
  subject?: string
  message: string
  status: ContactStatus
  ipAddress?: string
  adminNotes?: string
  createdAt: string
  updatedAt: string
}

export interface CreateContactDTO {
  name: string
  email: string
  subject?: string
  message: string
}
