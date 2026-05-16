import type { AuditAction } from './audit-log'
import type { Role } from './user'

/** Badge için seçilebilecek renk paleti anahtarları. Backend ile string olarak iletilir. */
export type PaletteKey =
  | 'slate'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'pink'
  | 'rose'
  | 'red'
  | 'orange'
  | 'amber'
  | 'green'
  | 'emerald'
  | 'teal'
  | 'cyan'

export interface PaletteEntry {
  /** Background HSL rengi (hex). */
  bg: string
  /** Foreground/text rengi — kontrast için elle seçildi. */
  fg: string
  /** UI'da gösterilecek isim. */
  label: string
}

export const BADGE_PALETTE: Record<PaletteKey, PaletteEntry> = {
  slate: { bg: '#475569', fg: '#ffffff', label: 'Antrasit' },
  blue: { bg: '#3b82f6', fg: '#ffffff', label: 'Mavi' },
  indigo: { bg: '#6366f1', fg: '#ffffff', label: 'Çivit' },
  violet: { bg: '#8b5cf6', fg: '#ffffff', label: 'Mor' },
  pink: { bg: '#ec4899', fg: '#ffffff', label: 'Pembe' },
  rose: { bg: '#f43f5e', fg: '#ffffff', label: 'Gül' },
  red: { bg: '#ef4444', fg: '#ffffff', label: 'Kırmızı' },
  orange: { bg: '#f97316', fg: '#ffffff', label: 'Turuncu' },
  amber: { bg: '#f59e0b', fg: '#1a1a1a', label: 'Kehribar' },
  green: { bg: '#22c55e', fg: '#ffffff', label: 'Yeşil' },
  emerald: { bg: '#10b981', fg: '#ffffff', label: 'Zümrüt' },
  teal: { bg: '#14b8a6', fg: '#ffffff', label: 'Turkuaz' },
  cyan: { bg: '#06b6d4', fg: '#ffffff', label: 'Camgöbeği' },
}

export const PALETTE_KEYS = Object.keys(BADGE_PALETTE) as PaletteKey[]

/**
 * Bir badge'in rengi: hazır palette key'i ('blue', 'rose', ...) veya custom hex ('#7c3aed').
 * String tutuyoruz çünkü backend free-form yazabilsin; UI helper'ları (paletteStyle) ayırt eder.
 */
export type ColorValue = PaletteKey | string

export interface BadgeColorMap {
  roles: Record<Role, ColorValue>
  actions: Record<AuditAction, ColorValue>
}

export const DEFAULT_BADGE_COLORS: BadgeColorMap = {
  roles: {
    admin: 'violet',
    teacher: 'blue',
    sales: 'emerald',
  },
  actions: {
    create: 'green',
    update: 'blue',
    delete: 'red',
    assign: 'violet',
    blacklist_add: 'rose',
    blacklist_remove: 'orange',
    // config_change: önceden 'amber' idi — turuncu üstüne siyah text estetik değildi.
    // indigo (#6366f1) sistem ayarı hissi verir + beyaz text okunaklı kontrast.
    config_change: 'indigo',
    csv_import: 'cyan',
    login: 'slate',
    logout: 'slate',
  },
}
