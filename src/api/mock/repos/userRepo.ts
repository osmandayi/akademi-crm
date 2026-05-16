import type { CreateUserDto, UpdateUserDto, User } from '@/domain'
import { NotFoundError, ValidationError } from '@/api/errors'
import type { MockDb } from '../storage'
import { generateId, nowIso } from './helpers'

export function listUsers(db: MockDb): User[] {
  return [...db.users].sort((a, b) => a.name.localeCompare(b.name, 'tr'))
}

export function findUserById(db: MockDb, id: string): User | undefined {
  return db.users.find((u) => u.id === id)
}

export function findUserByEmail(db: MockDb, email: string): User | undefined {
  const lower = email.toLowerCase()
  return db.users.find((u) => u.email.toLowerCase() === lower)
}

export function createUser(db: MockDb, dto: CreateUserDto): User {
  if (findUserByEmail(db, dto.email)) {
    throw new ValidationError('Bu e-posta zaten kayıtlı.', { email: 'Bu e-posta zaten kayıtlı.' })
  }
  const user: User = {
    id: generateId('user'),
    email: dto.email,
    name: dto.name,
    role: dto.role,
    isActive: true,
    createdAt: nowIso(),
  }
  db.users.push(user)
  db.passwords[user.id] = dto.password
  return user
}

export function updateUser(db: MockDb, id: string, dto: UpdateUserDto): User {
  const user = findUserById(db, id)
  if (!user) throw new NotFoundError('Kullanıcı', id)
  if (dto.name !== undefined) user.name = dto.name
  if (dto.role !== undefined) user.role = dto.role
  if (dto.isActive !== undefined) user.isActive = dto.isActive
  return user
}

export function verifyPassword(db: MockDb, email: string, password: string): User | null {
  const user = findUserByEmail(db, email)
  if (!user || !user.isActive) return null
  return db.passwords[user.id] === password ? user : null
}
