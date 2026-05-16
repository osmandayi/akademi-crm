import type { Id, IsoDate } from './common'

export interface Student {
  id: Id
  fullName: string
  grade?: string
  school?: string
  notes?: string
  assignedTeacherId?: Id
  assignedSalesId?: Id
  source?: string
  tags: string[]
  createdAt: IsoDate
  updatedAt: IsoDate
  createdBy: Id
}

export interface CreateStudentDto {
  fullName: string
  grade?: string
  school?: string
  notes?: string
  source?: string
  tags?: string[]
}

export interface UpdateStudentDto {
  fullName?: string
  grade?: string
  school?: string
  notes?: string
  source?: string
  tags?: string[]
}

export interface AssignStudentDto {
  assignedTeacherId?: Id | null
  assignedSalesId?: Id | null
}
