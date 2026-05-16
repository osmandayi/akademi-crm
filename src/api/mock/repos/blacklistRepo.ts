import type { AddBlacklistDto, BlacklistEntry, ListParams, Paginated } from '@/domain'
import { NotFoundError } from '@/api/errors'
import type { MockDb } from '../storage'
import { generateId, nowIso, paginate } from './helpers'

export function listBlacklist(db: MockDb, params: ListParams): Paginated<BlacklistEntry> {
  return paginate(db.blacklist, params, {
    search: (b) => [b.phoneNormalized, b.studentName ?? '', b.reason],
    filterFn: (b) => {
      const f = params.filters
      if (!f) return true
      if (f.addedBy && b.addedBy !== f.addedBy) return false
      if (f.dateFrom && b.addedAt < (f.dateFrom as string)) return false
      if (f.dateTo && b.addedAt > (f.dateTo as string)) return false
      return true
    },
    sortAccessors: {
      addedAt: (b) => b.addedAt,
      phoneNormalized: (b) => b.phoneNormalized,
      reason: (b) => b.reason,
    },
  })
}

export function lookupBlacklist(db: MockDb, phoneNormalized: string): BlacklistEntry | null {
  return db.blacklist.find((b) => b.phoneNormalized === phoneNormalized) ?? null
}

export function addBlacklist(db: MockDb, dto: AddBlacklistDto, addedBy: string): BlacklistEntry {
  // Aynı numara zaten varsa mevcut girdiyi döndür (idempotent)
  const existing = lookupBlacklist(db, dto.phoneNormalized)
  if (existing) return existing

  const entry: BlacklistEntry = {
    id: generateId('blk'),
    phoneNormalized: dto.phoneNormalized,
    studentName: dto.studentName,
    reason: dto.reason,
    addedBy,
    addedAt: nowIso(),
    contactIdAtTimeOfAdd: dto.contactIdAtTimeOfAdd,
  }
  db.blacklist.push(entry)
  return entry
}

export function removeBlacklist(db: MockDb, id: string): void {
  const idx = db.blacklist.findIndex((b) => b.id === id)
  if (idx === -1) throw new NotFoundError('Kara liste kaydı', id)
  db.blacklist.splice(idx, 1)
}
