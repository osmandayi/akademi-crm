import { addDays, addMonths, differenceInDays } from 'date-fns'
import type { CallStatus } from '@/domain/call-log'
import type { ConfigSnapshot } from '@/domain/config'
import type { AlertLevel } from '@/domain/common'

/**
 * Bir çağrı statüsüne göre bir sonraki arama tarihini hesaplar.
 * Config'ten gelen periyotları kullanır — config değişirse sonraki hesaplamalar etkilenir.
 * Eski call_log'lardaki nextCallDate snapshot olduğu için değişmez.
 */
export function computeNextCallDate(
  status: CallStatus,
  config: ConfigSnapshot,
  base: Date = new Date(),
): Date {
  switch (status) {
    case 'unreachable':
      return addDays(base, config.period_unreachable_days)
    case 'busy':
      return addDays(base, config.period_busy_days)
    case 'call_later':
      return addDays(base, config.period_call_later_days)
    case 'wrong_number':
      return addDays(base, config.period_wrong_number_days)
    case 'talked':
      return addMonths(base, config.period_talked_months)
  }
}

/**
 * Bir sonraki arama tarihine göre alert seviyesini döner.
 *  - overdue: tarih geçmiş (kırmızı)
 *  - soon: threshold içinde (sarı)
 *  - ok: threshold dışında, gelecekte (yeşil/gizli)
 *  - none: nextCallDate yok (henüz aranmamış / yeni eklendi)
 */
export function getAlertLevel(
  nextCallDate: string | Date | undefined | null,
  thresholdDays: number,
  now: Date = new Date(),
): AlertLevel {
  if (!nextCallDate) return 'none'
  const target = typeof nextCallDate === 'string' ? new Date(nextCallDate) : nextCallDate
  const diff = differenceInDays(target, now)
  if (diff < 0) return 'overdue'
  if (diff <= thresholdDays) return 'soon'
  return 'ok'
}
