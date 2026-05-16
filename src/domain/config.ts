import type { Id, IsoDate } from './common'

export type ConfigKey =
  | 'period_unreachable_days'
  | 'period_talked_months'
  | 'period_call_later_days'
  | 'period_busy_days'
  | 'period_wrong_number_days'
  | 'threshold_days'

export const CONFIG_KEYS: ConfigKey[] = [
  'period_unreachable_days',
  'period_talked_months',
  'period_call_later_days',
  'period_busy_days',
  'period_wrong_number_days',
  'threshold_days',
]

export const CONFIG_LABELS: Record<ConfigKey, string> = {
  period_unreachable_days: 'Ulaşılamadı sonrası tekrar arama (gün)',
  period_talked_months: 'Görüşüldü sonrası tekrar arama (ay)',
  period_call_later_days: '"Sonra ara" sonrası gün',
  period_busy_days: 'Meşgul sonrası gün',
  period_wrong_number_days: 'Yanlış numara sonrası gün',
  threshold_days: 'Alert eşiği (gün)',
}

export const DEFAULT_CONFIG: Record<ConfigKey, number> = {
  period_unreachable_days: 3,
  period_talked_months: 6,
  period_call_later_days: 7,
  period_busy_days: 1,
  period_wrong_number_days: 30,
  threshold_days: 3,
}

export interface ConfigEntry {
  key: ConfigKey
  value: number
  updatedAt: IsoDate
  updatedBy: Id
}

export type ConfigSnapshot = Record<ConfigKey, number>
