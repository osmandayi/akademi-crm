import type { CSSProperties } from 'react'
import { BADGE_PALETTE, type PaletteKey } from '@/domain/appearance'

/**
 * Bir badge için renk değeri:
 *  - PaletteKey ('blue', 'rose', vb.) → hazır palet
 *  - "#rrggbb" → custom hex (admin tarafından color picker ile seçilen)
 *
 * Backend string olarak saklar; helper'lar bu union'ı normalize eder.
 */
export type ColorValue = PaletteKey | string

export function isHex(value: string | undefined): value is `#${string}` {
  return typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)
}

export function isPaletteKey(value: string | undefined): value is PaletteKey {
  return typeof value === 'string' && value in BADGE_PALETTE
}

/** WCAG relative luminance (0–1) — kontrast hesaplama için. */
function relativeLuminance(hex: string): number {
  let h = hex.replace('#', '')
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  }
  const r = parseInt(h.slice(0, 2), 16) / 255
  const g = parseInt(h.slice(2, 4), 16) / 255
  const b = parseInt(h.slice(4, 6), 16) / 255
  const linear = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** Bir background hex için en uygun text rengini döner. */
export function contrastForegroundFor(hex: string): string {
  return relativeLuminance(hex) > 0.5 ? '#1a1a1a' : '#ffffff'
}

/** Bir palette key veya hex değer için inline style üretir. */
export function paletteStyle(value: string | undefined): CSSProperties {
  if (isHex(value)) {
    return { backgroundColor: value, color: contrastForegroundFor(value) }
  }
  if (isPaletteKey(value)) {
    const entry = BADGE_PALETTE[value]
    return { backgroundColor: entry.bg, color: entry.fg }
  }
  const fallback = BADGE_PALETTE.slate
  return { backgroundColor: fallback.bg, color: fallback.fg }
}

/** Swatch dot'u için sadece background. */
export function paletteDotStyle(value: string | undefined): CSSProperties {
  if (isHex(value)) return { backgroundColor: value }
  if (isPaletteKey(value)) return { backgroundColor: BADGE_PALETTE[value].bg }
  return { backgroundColor: BADGE_PALETTE.slate.bg }
}
