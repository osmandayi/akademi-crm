import { describe, it, expect } from 'vitest'
import { normalizePhone, formatPhone, tryNormalizePhone, InvalidPhoneError } from './phone'

describe('normalizePhone', () => {
  it('keeps already normalized number', () => {
    expect(normalizePhone('905321234567')).toBe('905321234567')
  })

  it('handles +90 with spaces', () => {
    expect(normalizePhone('+90 532 123 45 67')).toBe('905321234567')
  })

  it('handles 0 prefix', () => {
    expect(normalizePhone('0532 123 45 67')).toBe('905321234567')
  })

  it('handles dashes', () => {
    expect(normalizePhone('0532-123-4567')).toBe('905321234567')
  })

  it('handles bare 10 digits', () => {
    expect(normalizePhone('5321234567')).toBe('905321234567')
  })

  it('handles parentheses', () => {
    expect(normalizePhone('(0532) 123 45 67')).toBe('905321234567')
  })

  it('throws on too short', () => {
    expect(() => normalizePhone('1234')).toThrow(InvalidPhoneError)
  })

  it('throws on empty', () => {
    expect(() => normalizePhone('')).toThrow(InvalidPhoneError)
  })

  it('throws on too long', () => {
    expect(() => normalizePhone('905321234567890')).toThrow(InvalidPhoneError)
  })

  it('throws on 11 digit not starting with 0', () => {
    expect(() => normalizePhone('15321234567')).toThrow(InvalidPhoneError)
  })
})

describe('tryNormalizePhone', () => {
  it('returns normalized on valid', () => {
    expect(tryNormalizePhone('+90 532 123 45 67')).toBe('905321234567')
  })

  it('returns null on invalid', () => {
    expect(tryNormalizePhone('foo')).toBeNull()
  })
})

describe('formatPhone', () => {
  it('formats normalized phone', () => {
    expect(formatPhone('905321234567')).toBe('+90 532 123 45 67')
  })

  it('returns input unchanged if not normalized', () => {
    expect(formatPhone('5321234567')).toBe('5321234567')
  })
})
