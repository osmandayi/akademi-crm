/**
 * Türkiye telefon numarası normalizasyonu.
 * Hedef format: "905XXXXXXXXX" (12 hane, baş "90" + 10 haneli numara)
 *
 * Kabul edilen girişler:
 *  - "+90 532 123 45 67"
 *  - "0532 123 45 67"
 *  - "532-123-4567"
 *  - "905321234567"
 *  - "5321234567"
 */

export class InvalidPhoneError extends Error {
  constructor(public readonly input: string) {
    super(`Geçersiz telefon numarası: "${input}"`)
    this.name = 'InvalidPhoneError'
  }
}

export function normalizePhone(input: string): string {
  if (typeof input !== 'string') throw new InvalidPhoneError(String(input))
  const digits = input.replace(/\D/g, '')

  if (digits.length === 12 && digits.startsWith('90')) return digits
  if (digits.length === 11 && digits.startsWith('0')) return '9' + digits
  if (digits.length === 10) return '90' + digits

  throw new InvalidPhoneError(input)
}

export function tryNormalizePhone(input: string): string | null {
  try {
    return normalizePhone(input)
  } catch {
    return null
  }
}

/** "905321234567" → "+90 532 123 45 67" */
export function formatPhone(normalized: string): string {
  if (normalized.length !== 12 || !normalized.startsWith('90')) {
    return normalized
  }
  const a = normalized.slice(2, 5)
  const b = normalized.slice(5, 8)
  const c = normalized.slice(8, 10)
  const d = normalized.slice(10, 12)
  return `+90 ${a} ${b} ${c} ${d}`
}

export function isValidPhone(input: string): boolean {
  return tryNormalizePhone(input) !== null
}
