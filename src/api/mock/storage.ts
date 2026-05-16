import type {
  AuditLog,
  BadgeColorMap,
  BlacklistEntry,
  CallLog,
  ConfigEntry,
  Contact,
  Student,
  User,
} from '@/domain'

/** Mock database snapshot — JSON-serializable. */
export interface MockDb {
  users: User[]
  students: Student[]
  contacts: Contact[]
  callLogs: CallLog[]
  blacklist: BlacklistEntry[]
  config: ConfigEntry[]
  auditLogs: AuditLog[]
  appearance?: BadgeColorMap
  /** Mock için saklanan kullanıcı şifreleri — sadece prototip. */
  passwords: Record<string, string>
}

const STORAGE_KEY = 'AKADEMI_CRM_DB_v3'

export function loadDb(): MockDb | null {
  if (typeof localStorage === 'undefined') return null
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as MockDb
  } catch {
    console.warn('[mock] localStorage parse failed, resetting')
    localStorage.removeItem(STORAGE_KEY)
    return null
  }
}

export function saveDb(db: MockDb): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch (err) {
    console.error('[mock] localStorage save failed (quota?):', err)
  }
}

export function resetDb(): void {
  if (typeof localStorage === 'undefined') return
  localStorage.removeItem(STORAGE_KEY)
}

export function getStorageSizeKb(): number {
  if (typeof localStorage === 'undefined') return 0
  const raw = localStorage.getItem(STORAGE_KEY)
  return raw ? Math.round(new Blob([raw]).size / 1024) : 0
}
