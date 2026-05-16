import { describe, expect, it } from 'vitest'
import {
  applyMapping,
  buildSampleCsv,
  detectColumnMapping,
  normalizeRelation,
  validatePreview,
} from './csv'

describe('detectColumnMapping', () => {
  it('detects Turkish headers', () => {
    const m = detectColumnMapping(['Ad Soyad', 'Sınıf', 'Telefon', 'Yakınlık'])
    expect(m.fullName).toBe('Ad Soyad')
    expect(m.grade).toBe('Sınıf')
    expect(m.phone).toBe('Telefon')
    expect(m.relation).toBe('Yakınlık')
  })

  it('detects English headers', () => {
    const m = detectColumnMapping(['Full Name', 'Grade', 'Phone', 'Relation'])
    expect(m.fullName).toBe('Full Name')
    expect(m.grade).toBe('Grade')
    expect(m.phone).toBe('Phone')
    expect(m.relation).toBe('Relation')
  })

  it('handles mixed case and partial matches', () => {
    const m = detectColumnMapping(['öğrenci adı', 'okul ismi', 'gsm no'])
    expect(m.fullName).toBe('öğrenci adı')
    expect(m.school).toBe('okul ismi')
    expect(m.phone).toBe('gsm no')
  })

  it('returns empty mapping when nothing matches', () => {
    const m = detectColumnMapping(['xyz', 'foo', 'bar'])
    expect(Object.keys(m)).toHaveLength(0)
  })
})

describe('normalizeRelation', () => {
  it('maps Turkish relations', () => {
    expect(normalizeRelation('anne')).toBe('mother')
    expect(normalizeRelation('baba')).toBe('father')
    expect(normalizeRelation('Abi')).toBe('sibling')
    expect(normalizeRelation('kardeş')).toBe('sibling')
    expect(normalizeRelation('Kendisi')).toBe('self')
    expect(normalizeRelation('Vasi')).toBe('guardian')
  })

  it('maps English relations', () => {
    expect(normalizeRelation('mother')).toBe('mother')
    expect(normalizeRelation('FATHER')).toBe('father')
    expect(normalizeRelation('sibling')).toBe('sibling')
    expect(normalizeRelation('self')).toBe('self')
  })

  it('defaults to "other" when unknown', () => {
    expect(normalizeRelation('teyze')).toBe('other')
    expect(normalizeRelation('')).toBe('other')
    expect(normalizeRelation(undefined)).toBe('other')
  })
})

describe('applyMapping', () => {
  it('maps rows to CsvStudentRow', () => {
    const rows = [
      { name: 'Ayşe', tel: '5321234567', yakin: 'anne' },
      { name: 'Mehmet', tel: '5331234567', yakin: 'kendisi' },
    ]
    const mapping = { fullName: 'name', phone: 'tel', relation: 'yakin' }
    const result = applyMapping(rows, mapping)
    expect(result).toHaveLength(2)
    expect(result[0]).toMatchObject({
      rowIndex: 2,
      fullName: 'Ayşe',
      phone: '5321234567',
      relation: 'mother',
    })
    expect(result[1].relation).toBe('self')
    expect(result[1].rowIndex).toBe(3)
  })

  it('falls back contactName to fullName when not mapped', () => {
    const rows = [{ name: 'Ayşe', tel: '5321234567' }]
    const mapping = { fullName: 'name', phone: 'tel' }
    const result = applyMapping(rows, mapping)
    expect(result[0].contactName).toBe('Ayşe')
  })

  it('returns empty strings for missing mappings', () => {
    const rows = [{ name: 'X' }]
    const result = applyMapping(rows, { fullName: 'name' })
    expect(result[0].phone).toBe('')
    expect(result[0].grade).toBeUndefined()
  })
})

describe('validatePreview', () => {
  it('flags missing required fields', () => {
    const result = validatePreview({}, [])
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.errors.some((e) => e.includes('fullName'))).toBe(true)
    expect(result.errors.some((e) => e.includes('phone'))).toBe(true)
  })

  it('warns about empty values', () => {
    const result = validatePreview(
      { fullName: 'name', phone: 'tel' },
      [
        { rowIndex: 2, fullName: '', phone: '', contactName: '', relation: 'other' },
        { rowIndex: 3, fullName: 'A', phone: '5321234567', contactName: 'A', relation: 'self' },
      ],
    )
    expect(result.errors).toHaveLength(0)
    expect(result.warnings.length).toBeGreaterThan(0)
  })
})

describe('buildSampleCsv', () => {
  it('returns a CSV with header and rows', () => {
    const csv = buildSampleCsv()
    expect(csv).toContain('fullName')
    expect(csv).toContain('relation')
    const lines = csv.trim().split(/\r?\n/)
    expect(lines.length).toBeGreaterThan(1)
  })
})
