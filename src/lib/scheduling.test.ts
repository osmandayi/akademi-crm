import { describe, it, expect } from 'vitest'
import { addDays, addMonths } from 'date-fns'
import { computeNextCallDate, getAlertLevel } from './scheduling'
import { DEFAULT_CONFIG } from '@/domain/config'

const BASE = new Date('2026-05-16T10:00:00Z')

describe('computeNextCallDate', () => {
  it('unreachable → base + period_unreachable_days', () => {
    const result = computeNextCallDate('unreachable', DEFAULT_CONFIG, BASE)
    expect(result.toISOString()).toBe(addDays(BASE, DEFAULT_CONFIG.period_unreachable_days).toISOString())
  })

  it('talked → base + period_talked_months', () => {
    const result = computeNextCallDate('talked', DEFAULT_CONFIG, BASE)
    expect(result.toISOString()).toBe(addMonths(BASE, DEFAULT_CONFIG.period_talked_months).toISOString())
  })

  it('call_later → base + period_call_later_days', () => {
    const result = computeNextCallDate('call_later', DEFAULT_CONFIG, BASE)
    expect(result.toISOString()).toBe(addDays(BASE, DEFAULT_CONFIG.period_call_later_days).toISOString())
  })

  it('wrong_number → base + period_wrong_number_days', () => {
    const result = computeNextCallDate('wrong_number', DEFAULT_CONFIG, BASE)
    expect(result.toISOString()).toBe(addDays(BASE, DEFAULT_CONFIG.period_wrong_number_days).toISOString())
  })

  it('busy → base + period_busy_days', () => {
    const result = computeNextCallDate('busy', DEFAULT_CONFIG, BASE)
    expect(result.toISOString()).toBe(addDays(BASE, DEFAULT_CONFIG.period_busy_days).toISOString())
  })

  it('respects custom config', () => {
    const custom = { ...DEFAULT_CONFIG, period_unreachable_days: 7 }
    const result = computeNextCallDate('unreachable', custom, BASE)
    expect(result.toISOString()).toBe(addDays(BASE, 7).toISOString())
  })
})

describe('getAlertLevel', () => {
  const now = new Date('2026-05-16T10:00:00Z')

  it('returns "none" when nextCallDate is undefined', () => {
    expect(getAlertLevel(undefined, 3, now)).toBe('none')
  })

  it('returns "overdue" for past date', () => {
    expect(getAlertLevel(addDays(now, -1).toISOString(), 3, now)).toBe('overdue')
  })

  it('returns "soon" within threshold (1 day away)', () => {
    expect(getAlertLevel(addDays(now, 1).toISOString(), 3, now)).toBe('soon')
  })

  it('returns "soon" exactly at threshold', () => {
    expect(getAlertLevel(addDays(now, 3).toISOString(), 3, now)).toBe('soon')
  })

  it('returns "ok" beyond threshold', () => {
    expect(getAlertLevel(addDays(now, 4).toISOString(), 3, now)).toBe('ok')
  })

  it('accepts Date instance directly', () => {
    expect(getAlertLevel(addDays(now, 1), 3, now)).toBe('soon')
  })
})
