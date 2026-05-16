import type {
  AssignStudentDto,
  CreateStudentDto,
  ListParams,
  Paginated,
  Student,
  UpdateStudentDto,
  User,
} from '@/domain'
import { NotFoundError } from '@/api/errors'
import type { MockDb } from '../storage'
import { generateId, nowIso, paginate } from './helpers'

export interface StudentScope {
  user: User
}

function applyScope(items: Student[], scope: StudentScope): Student[] {
  const { user } = scope
  if (user.role === 'admin') return items
  if (user.role === 'sales') return items.filter((s) => s.assignedSalesId === user.id)
  if (user.role === 'teacher') return items.filter((s) => s.assignedTeacherId === user.id)
  return []
}

export function listStudents(
  db: MockDb,
  params: ListParams,
  scope: StudentScope,
): Paginated<Student> {
  const scoped = applyScope(db.students, scope)
  return paginate(scoped, params, {
    search: (s) => [s.fullName, s.school ?? '', s.grade ?? '', s.source ?? ''],
    filterFn: (s) => {
      const f = params.filters
      if (!f) return true
      if (f.assignedSalesId && s.assignedSalesId !== f.assignedSalesId) return false
      if (f.assignedTeacherId && s.assignedTeacherId !== f.assignedTeacherId) return false
      if (f.grade && s.grade !== f.grade) return false
      if (f.source && s.source !== f.source) return false
      if (Array.isArray(f.tags) && (f.tags as string[]).length > 0) {
        const wanted = f.tags as string[]
        if (!wanted.every((t) => s.tags.includes(t))) return false
      }
      return true
    },
    sortAccessors: {
      fullName: (s) => s.fullName,
      createdAt: (s) => s.createdAt,
      updatedAt: (s) => s.updatedAt,
      grade: (s) => s.grade ?? '',
    },
  })
}

export function getStudent(db: MockDb, id: string, scope: StudentScope): Student {
  const student = db.students.find((s) => s.id === id)
  if (!student) throw new NotFoundError('Öğrenci', id)
  const scoped = applyScope([student], scope)
  if (scoped.length === 0) throw new NotFoundError('Öğrenci', id)
  return student
}

export function createStudent(
  db: MockDb,
  dto: CreateStudentDto,
  createdBy: string,
): Student {
  const now = nowIso()
  const student: Student = {
    id: generateId('stu'),
    fullName: dto.fullName,
    grade: dto.grade,
    school: dto.school,
    notes: dto.notes,
    source: dto.source,
    tags: dto.tags ?? [],
    createdAt: now,
    updatedAt: now,
    createdBy,
  }
  db.students.push(student)
  return student
}

export function updateStudent(
  db: MockDb,
  id: string,
  dto: UpdateStudentDto,
  scope: StudentScope,
): Student {
  const student = getStudent(db, id, scope)
  if (dto.fullName !== undefined) student.fullName = dto.fullName
  if (dto.grade !== undefined) student.grade = dto.grade
  if (dto.school !== undefined) student.school = dto.school
  if (dto.notes !== undefined) student.notes = dto.notes
  if (dto.source !== undefined) student.source = dto.source
  if (dto.tags !== undefined) student.tags = dto.tags
  student.updatedAt = nowIso()
  return student
}

export function assignStudent(db: MockDb, id: string, dto: AssignStudentDto): Student {
  const student = db.students.find((s) => s.id === id)
  if (!student) throw new NotFoundError('Öğrenci', id)
  if (dto.assignedSalesId !== undefined) {
    student.assignedSalesId = dto.assignedSalesId ?? undefined
  }
  if (dto.assignedTeacherId !== undefined) {
    student.assignedTeacherId = dto.assignedTeacherId ?? undefined
  }
  student.updatedAt = nowIso()
  return student
}
