import type { Id, IsoDate } from './common'

export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'assign'
  | 'blacklist_add'
  | 'blacklist_remove'
  | 'config_change'
  | 'csv_import'
  | 'login'
  | 'logout'

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  create: 'Oluştur',
  update: 'Güncelle',
  delete: 'Sil',
  assign: 'Atama',
  blacklist_add: 'Kara liste ekle',
  blacklist_remove: 'Kara liste çıkar',
  config_change: 'Konfig değişimi',
  csv_import: 'CSV içe aktarım',
  login: 'Giriş',
  logout: 'Çıkış',
}

export type AuditEntity =
  | 'student'
  | 'contact'
  | 'call_log'
  | 'blacklist'
  | 'config'
  | 'user'
  | 'auth'

export interface AuditLog {
  id: Id
  userId: Id
  action: AuditAction
  entityType: AuditEntity
  entityId: Id
  before?: unknown
  after?: unknown
  at: IsoDate
}

export interface CreateAuditLogDto {
  userId: Id
  action: AuditAction
  entityType: AuditEntity
  entityId: Id
  before?: unknown
  after?: unknown
}
