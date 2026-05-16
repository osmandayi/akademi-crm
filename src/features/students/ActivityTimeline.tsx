import { useMemo } from 'react'
import {
  Ban,
  Pencil,
  PhoneCall,
  UserCog,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import type { TimelineEntry, User } from '@/domain'
import { CONTACT_RELATION_LABELS } from '@/domain'
import { CallStatusBadge } from '@/components/CallStatusBadge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useStudentTimeline } from '@/hooks/useStudents'
import { useUsers } from '@/hooks/useUsers'
import { formatDateTime, formatRelative } from '@/lib/date'
import { formatPhone } from '@/lib/phone'
import { cn } from '@/lib/cn'

interface ActivityTimelineProps {
  studentId: string
}

interface IconConfig {
  Icon: LucideIcon
  color: string
}

function getIconConfig(entry: TimelineEntry): IconConfig {
  switch (entry.kind) {
    case 'call':
      return { Icon: PhoneCall, color: 'bg-primary/10 text-primary' }
    case 'student_update':
      return { Icon: Pencil, color: 'bg-muted text-muted-foreground' }
    case 'assignment':
      return { Icon: UserCog, color: 'bg-secondary text-secondary-foreground' }
    case 'contact_create':
      return { Icon: UserPlus, color: 'bg-success/15 text-success' }
    case 'contact_blacklisted':
      return { Icon: Ban, color: 'bg-destructive/15 text-destructive' }
  }
}

export function ActivityTimeline({ studentId }: ActivityTimelineProps) {
  const { data: entries, isLoading, error } = useStudentTimeline(studentId)
  const { data: users } = useUsers()

  const userById = useMemo(() => {
    const map = new Map<string, User>()
    for (const u of users ?? []) map.set(u.id, u)
    return map
  }, [users])

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Aktivite Zaman Çizelgesi</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Yükleniyor…</p>}
        {error && (
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : 'Yüklenemedi'}
          </p>
        )}
        {!isLoading && entries && entries.length === 0 && (
          <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            Bu öğrenci için henüz kayıtlı aktivite yok.
          </p>
        )}
        {entries && entries.length > 0 && (
          <ol className="relative space-y-4 border-l border-border pl-6">
            {entries.map((entry, idx) => {
              const { Icon, color } = getIconConfig(entry)
              const actor = userById.get(entry.userId)?.name ?? 'Bilinmeyen kullanıcı'
              const isLast = idx === entries.length - 1
              return (
                <li key={entry.id} className={cn('relative', !isLast && 'pb-2')}>
                  <span
                    className={cn(
                      'absolute -left-[34px] flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-background',
                      color,
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <TimelineItem entry={entry} actor={actor} />
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

interface TimelineItemProps {
  entry: TimelineEntry
  actor: string
}

function TimelineItem({ entry, actor }: TimelineItemProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Header entry={entry} actor={actor} />
        <time
          className="shrink-0 text-xs text-muted-foreground"
          title={formatDateTime(entry.at)}
        >
          {formatRelative(entry.at)}
        </time>
      </div>
      <Body entry={entry} />
    </div>
  )
}

function Header({ entry, actor }: { entry: TimelineEntry; actor: string }) {
  switch (entry.kind) {
    case 'call':
      return (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{actor}</span>
          <span className="text-muted-foreground">{entry.contactName}'i aradı</span>
          <CallStatusBadge status={entry.status} />
        </div>
      )
    case 'student_update':
      return (
        <p className="text-sm">
          <span className="font-medium">{actor}</span>
          <span className="text-muted-foreground"> öğrenci bilgilerini güncelledi</span>
        </p>
      )
    case 'assignment':
      return (
        <p className="text-sm">
          <span className="font-medium">{actor}</span>
          <span className="text-muted-foreground"> atamayı güncelledi</span>
        </p>
      )
    case 'contact_create':
      return (
        <p className="text-sm">
          <span className="font-medium">{actor}</span>
          <span className="text-muted-foreground"> yeni kontak ekledi: </span>
          <span className="font-medium">{entry.contactName}</span>
          {entry.relation && (
            <span className="text-muted-foreground">
              {' '}
              ({CONTACT_RELATION_LABELS[entry.relation]})
            </span>
          )}
        </p>
      )
    case 'contact_blacklisted':
      return (
        <p className="text-sm">
          <span className="font-medium">{actor}</span>
          <span className="text-muted-foreground"> kara listeye taşıdı: </span>
          <span className="font-medium">{entry.contactName}</span>
        </p>
      )
  }
}

function Body({ entry }: { entry: TimelineEntry }) {
  switch (entry.kind) {
    case 'call':
      return (
        <div className="space-y-1 rounded-md border bg-muted/30 p-2 text-sm">
          {entry.note ? (
            <p className="whitespace-pre-wrap text-foreground">{entry.note}</p>
          ) : (
            <p className="text-xs italic text-muted-foreground">— not yazılmadı —</p>
          )}
          <p className="text-xs text-muted-foreground">
            Sıradaki arama: {formatRelative(entry.nextCallDate)}
          </p>
        </div>
      )
    case 'student_update': {
      const changes = diffSummary(entry.before, entry.after)
      if (changes.length === 0) {
        return <p className="text-xs text-muted-foreground">Değişiklik özeti yok.</p>
      }
      return (
        <ul className="space-y-0.5 text-xs text-muted-foreground">
          {changes.map((c) => (
            <li key={c.field}>
              <span className="font-medium">{c.field}:</span>{' '}
              <span className="text-foreground">{c.summary}</span>
            </li>
          ))}
        </ul>
      )
    }
    case 'assignment':
      return (
        <p className="text-xs text-muted-foreground">
          {entry.assignedSalesId === null && entry.assignedTeacherId === null
            ? 'Atama kaldırıldı.'
            : 'Yeni atama uygulandı.'}
        </p>
      )
    case 'contact_create':
      return entry.phoneNormalized ? (
        <p className="text-xs font-mono text-muted-foreground">
          {formatPhone(entry.phoneNormalized)}
        </p>
      ) : null
    case 'contact_blacklisted':
      return (
        <div className="space-y-0.5 text-xs">
          {entry.phoneNormalized && (
            <p className="font-mono text-muted-foreground">{formatPhone(entry.phoneNormalized)}</p>
          )}
          {entry.reason && (
            <p>
              <span className="text-muted-foreground">Sebep: </span>
              <span className="text-foreground">{entry.reason}</span>
            </p>
          )}
        </div>
      )
  }
}

/** before/after objelerinden basit "field: eski → yeni" özeti. */
function diffSummary(
  before: Record<string, unknown> | undefined,
  after: Record<string, unknown> | undefined,
): { field: string; summary: string }[] {
  if (!after) return []
  const FIELD_LABELS: Record<string, string> = {
    fullName: 'Ad Soyad',
    grade: 'Sınıf',
    school: 'Okul',
    notes: 'Notlar',
    source: 'Kaynak',
    tags: 'Etiketler',
  }
  const changes: { field: string; summary: string }[] = []
  for (const key of Object.keys(FIELD_LABELS)) {
    const a = before?.[key]
    const b = after[key]
    if (JSON.stringify(a) === JSON.stringify(b)) continue
    const label = FIELD_LABELS[key]
    const beforeStr = formatValue(a)
    const afterStr = formatValue(b)
    changes.push({
      field: label,
      summary: beforeStr ? `${beforeStr} → ${afterStr}` : afterStr,
    })
  }
  return changes
}

function formatValue(v: unknown): string {
  if (v === undefined || v === null || v === '') return ''
  if (Array.isArray(v)) return v.length === 0 ? '—' : v.join(', ')
  return String(v)
}
