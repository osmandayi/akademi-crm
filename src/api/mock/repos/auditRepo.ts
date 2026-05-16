import type { AuditLog, CreateAuditLogDto, ListParams, Paginated } from '@/domain'
import type { MockDb } from '../storage'
import { generateId, nowIso, paginate } from './helpers'

export function listAudit(db: MockDb, params: ListParams): Paginated<AuditLog> {
  return paginate(db.auditLogs, params, {
    search: (a) => [a.action, a.entityType, a.entityId, a.userId],
    filterFn: (a) => {
      const filters = params.filters
      if (!filters) return true
      if (filters.userId && a.userId !== filters.userId) return false
      if (filters.action && a.action !== filters.action) return false
      if (filters.entityType && a.entityType !== filters.entityType) return false
      if (filters.dateFrom && a.at < (filters.dateFrom as string)) return false
      if (filters.dateTo && a.at > (filters.dateTo as string)) return false
      return true
    },
    sortAccessors: {
      at: (a) => a.at,
    },
  })
}

export function logAudit(db: MockDb, dto: CreateAuditLogDto): AuditLog {
  const entry: AuditLog = {
    id: generateId('audit'),
    ...dto,
    at: nowIso(),
  }
  db.auditLogs.push(entry)
  return entry
}
