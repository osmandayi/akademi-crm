import type { Id, IsoDate } from './common'

export type Role = 'admin' | 'teacher' | 'sales'

export interface User {
  id: Id
  email: string
  name: string
  role: Role
  isActive: boolean
  createdAt: IsoDate
}

export interface CreateUserDto {
  email: string
  name: string
  role: Role
  password: string
}

export interface UpdateUserDto {
  name?: string
  role?: Role
  isActive?: boolean
}
