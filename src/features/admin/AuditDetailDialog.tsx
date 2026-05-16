import type { AuditLog, ContactRelation, CallStatus } from '@/domain'
import { CALL_STATUS_LABELS, CONTACT_RELATION_LABELS } from '@/domain'
import { CONFIG_LABELS } from '@/domain/config'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { AuditActionBadge } from '@/components/AuditActionBadge'
import { useUsers } from '@/hooks/useUsers'
import { formatDateTime, formatRelative } from '@/lib/date'
import { formatPhone } from '@/lib/phone'

interface AuditDetailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  entry: AuditLog
}

export function AuditDetailDialog({ open, onOpenChange, entry }: AuditDetailDialogProps) {
  const { data: users } = useUsers()
  const usersById = new Map((users ?? []).map((u) => [u.id, u]))
  const user = usersById.get(entry.userId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AuditActionBadge action={entry.action} />
            <span className="text-muted-foreground">·</span>
            <span className="text-base">{entry.entityType}</span>
          </DialogTitle>
          <DialogDescription className="space-y-1">
            <span className="block">
              {user?.name ?? entry.userId} ·{' '}
              <span title={entry.at}>
                {formatDateTime(entry.at)} ({formatRelative(entry.at)})
              </span>
            </span>
            <span className="block font-mono text-xs">Entity ID: {entry.entityId}</span>
          </DialogDescription>
        </DialogHeader>

        <Body entry={entry} usersById={usersById} />
      </DialogContent>
    </Dialog>
  )
}

interface BodyProps {
  entry: AuditLog
  usersById: Map<string, { id: string; name: string }>
}

function Body({ entry, usersById }: BodyProps) {
  switch (entry.action) {
    case 'login':
    case 'logout':
      return (
        <InfoPanel>
          <Field label="Kullanıcı" value={usersById.get(entry.userId)?.name ?? entry.userId} />
          <Field label="İşlem" value={entry.action === 'login' ? 'Giriş yapıldı' : 'Çıkış yapıldı'} />
        </InfoPanel>
      )

    case 'config_change': {
      const before = (entry.before ?? {}) as { value?: number }
      const after = (entry.after ?? {}) as { value?: number }
      const label = CONFIG_LABELS[entry.entityId as keyof typeof CONFIG_LABELS]
      return (
        <InfoPanel>
          <Field label="Anahtar" value={label ?? entry.entityId} mono />
          <DiffField
            label="Değer"
            before={formatValue(before.value)}
            after={formatValue(after.value)}
          />
        </InfoPanel>
      )
    }

    case 'csv_import': {
      const after = (entry.after ?? {}) as { inserted?: number; total?: number }
      return (
        <InfoPanel>
          <Field label="Toplam satır" value={formatNumber(after.total)} />
          <Field label="Eklenen" value={formatNumber(after.inserted)} />
          {after.total != null && after.inserted != null && (
            <Field
              label="Atlanan"
              value={formatNumber(after.total - after.inserted)}
            />
          )}
        </InfoPanel>
      )
    }

    case 'assign': {
      const after = (entry.after ?? {}) as {
        assignedSalesId?: string | null
        assignedTeacherId?: string | null
      }
      return (
        <InfoPanel>
          <Field
            label="Atanan Danışman"
            value={
              after.assignedSalesId
                ? usersById.get(after.assignedSalesId)?.name ?? after.assignedSalesId
                : '— atama kaldırıldı —'
            }
          />
          <Field
            label="Atanan Öğretmen"
            value={
              after.assignedTeacherId
                ? usersById.get(after.assignedTeacherId)?.name ?? after.assignedTeacherId
                : '— atama yok —'
            }
          />
        </InfoPanel>
      )
    }

    case 'blacklist_add': {
      const after = (entry.after ?? {}) as {
        phoneNormalized?: string
        studentName?: string
        reason?: string
      }
      return (
        <InfoPanel>
          <Field label="Telefon" value={after.phoneNormalized ? formatPhone(after.phoneNormalized) : '—'} mono />
          {after.studentName && <Field label="Öğrenci" value={after.studentName} />}
          <Field label="Sebep" value={after.reason ?? '—'} />
        </InfoPanel>
      )
    }

    case 'blacklist_remove': {
      const before = (entry.before ?? {}) as { phoneNormalized?: string; reason?: string }
      return (
        <InfoPanel>
          <Field label="Telefon" value={before.phoneNormalized ? formatPhone(before.phoneNormalized) : '—'} mono />
          <Field label="Eski sebep" value={before.reason ?? '—'} />
          <Field label="Durum" value="Kara listeden çıkarıldı" />
        </InfoPanel>
      )
    }

    case 'create':
      return <CreateBody entry={entry} usersById={usersById} />

    case 'update':
      return <UpdateBody entry={entry} />

    case 'delete': {
      const before = (entry.before ?? {}) as Record<string, unknown>
      const fields = renderEntityFields(entry.entityType, before, usersById)
      return (
        <InfoPanel>
          {fields.length === 0 ? (
            <Field label="Detay" value="Detay bilgisi yok" />
          ) : (
            fields
          )}
          <Field label="Durum" value="Silindi" />
        </InfoPanel>
      )
    }

    default:
      return <FallbackBody entry={entry} />
  }
}

function CreateBody({ entry, usersById }: BodyProps) {
  const after = (entry.after ?? {}) as Record<string, unknown>
  const fields = renderEntityFields(entry.entityType, after, usersById)
  if (fields.length === 0) {
    return (
      <InfoPanel>
        <Field label="Entity" value={entry.entityType} />
        <Field label="Detay" value="Detay bilgisi yok" />
      </InfoPanel>
    )
  }
  return <InfoPanel>{fields}</InfoPanel>
}

function UpdateBody({ entry }: { entry: AuditLog }) {
  const before = (entry.before ?? {}) as Record<string, unknown>
  const after = (entry.after ?? {}) as Record<string, unknown>
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]))
  const diffs = keys
    .map((key) => ({
      key,
      before: before[key],
      after: after[key],
    }))
    .filter((d) => JSON.stringify(d.before) !== JSON.stringify(d.after))

  if (diffs.length === 0) {
    return (
      <InfoPanel>
        <Field label="Değişiklik" value="Değer farkı tespit edilmedi" />
      </InfoPanel>
    )
  }

  return (
    <InfoPanel>
      {diffs.map((d) => (
        <DiffField
          key={d.key}
          label={FIELD_LABEL_MAP[d.key] ?? d.key}
          before={formatValue(d.before)}
          after={formatValue(d.after)}
        />
      ))}
    </InfoPanel>
  )
}

function FallbackBody({ entry }: { entry: AuditLog }) {
  const after = (entry.after ?? {}) as Record<string, unknown>
  const before = (entry.before ?? {}) as Record<string, unknown>
  return (
    <InfoPanel>
      {Object.entries(after).map(([k, v]) => (
        <Field key={`a-${k}`} label={FIELD_LABEL_MAP[k] ?? k} value={formatValue(v)} />
      ))}
      {Object.entries(before).map(([k, v]) => (
        <Field
          key={`b-${k}`}
          label={`${FIELD_LABEL_MAP[k] ?? k} (önce)`}
          value={formatValue(v)}
        />
      ))}
    </InfoPanel>
  )
}

const FIELD_LABEL_MAP: Record<string, string> = {
  fullName: 'Ad Soyad',
  grade: 'Sınıf',
  school: 'Okul',
  notes: 'Notlar',
  source: 'Kaynak',
  tags: 'Etiketler',
  contactName: 'Kontak Adı',
  relation: 'Yakınlık',
  phoneNormalized: 'Telefon',
  studentId: 'Öğrenci ID',
  studentName: 'Öğrenci',
  reason: 'Sebep',
  value: 'Değer',
  status: 'Durum',
  inserted: 'Eklenen',
  total: 'Toplam',
  assignedSalesId: 'Atanan Danışman',
  assignedTeacherId: 'Atanan Öğretmen',
  email: 'E-posta',
  role: 'Rol',
  isActive: 'Aktif',
  nextCallDate: 'Sıradaki Arama',
}

function renderEntityFields(
  entityType: string,
  data: Record<string, unknown>,
  usersById: Map<string, { id: string; name: string }>,
): React.ReactNode[] {
  if (Object.keys(data).length === 0) return []
  const fields: React.ReactNode[] = []
  const order = ['fullName', 'contactName', 'studentName', 'email', 'phoneNormalized', 'relation', 'grade', 'school', 'role', 'reason', 'status']
  const seen = new Set<string>()
  const push = (key: string) => {
    if (seen.has(key) || !(key in data)) return
    seen.add(key)
    const value = data[key]
    fields.push(
      <Field
        key={key}
        label={FIELD_LABEL_MAP[key] ?? key}
        value={formatFieldValue(key, value, entityType, usersById)}
        mono={key === 'phoneNormalized'}
      />,
    )
  }
  for (const k of order) push(k)
  for (const k of Object.keys(data)) push(k)
  return fields
}

function formatFieldValue(
  key: string,
  value: unknown,
  _entityType: string,
  usersById: Map<string, { id: string; name: string }>,
): string {
  if (value == null) return '—'
  if (key === 'phoneNormalized' && typeof value === 'string') return formatPhone(value)
  if (key === 'relation' && typeof value === 'string') {
    return CONTACT_RELATION_LABELS[value as ContactRelation] ?? value
  }
  if (key === 'status' && typeof value === 'string') {
    return CALL_STATUS_LABELS[value as CallStatus] ?? value
  }
  if ((key === 'assignedSalesId' || key === 'assignedTeacherId') && typeof value === 'string') {
    return usersById.get(value)?.name ?? value
  }
  if (key === 'isActive') return value ? 'Evet' : 'Hayır'
  return formatValue(value)
}

function formatValue(v: unknown): string {
  if (v === undefined || v === null || v === '') return '—'
  if (Array.isArray(v)) return v.length === 0 ? '—' : v.join(', ')
  if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function formatNumber(v: unknown): string {
  if (typeof v !== 'number') return '—'
  return v.toLocaleString('tr-TR')
}

function InfoPanel({ children }: { children: React.ReactNode }) {
  return <div className="space-y-2 rounded-md border bg-muted/30 p-4 text-sm">{children}</div>
}

function Field({
  label,
  value,
  mono,
}: {
  label: string
  value: React.ReactNode
  mono?: boolean
}) {
  return (
    <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2 last:border-0 last:pb-0">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className={`col-span-2 ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

function DiffField({
  label,
  before,
  after,
}: {
  label: string
  before: string
  after: string
}) {
  return (
    <div className="grid grid-cols-3 gap-2 border-b border-border/40 pb-2 last:border-0 last:pb-0">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className="col-span-2 text-sm">
        <span className="text-muted-foreground line-through">{before}</span>
        <span className="mx-2 text-muted-foreground">→</span>
        <span className="font-medium">{after}</span>
      </span>
    </div>
  )
}
