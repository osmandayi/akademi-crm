import { format, formatDistanceToNowStrict, parseISO } from 'date-fns'
import { tr } from 'date-fns/locale'

export function formatDate(iso: string | undefined | null, fallback = '—'): string {
  if (!iso) return fallback
  try {
    return format(parseISO(iso), 'dd MMM yyyy', { locale: tr })
  } catch {
    return fallback
  }
}

export function formatDateTime(iso: string | undefined | null, fallback = '—'): string {
  if (!iso) return fallback
  try {
    return format(parseISO(iso), 'dd MMM yyyy HH:mm', { locale: tr })
  } catch {
    return fallback
  }
}

export function formatRelative(iso: string | undefined | null, fallback = '—'): string {
  if (!iso) return fallback
  try {
    return formatDistanceToNowStrict(parseISO(iso), { locale: tr, addSuffix: true })
  } catch {
    return fallback
  }
}
