import type { UserRole } from './auth'

export interface IUser {
  id: string
  email: string
  name: string
  role: UserRole
  mfaEnrolled: boolean
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateUserDTO {
  email: string
  name: string
  password: string
  role: 'editor' | 'super_admin'
}

export interface UpdateUserDTO {
  name?: string
  email?: string
  role?: 'editor' | 'super_admin'
}
