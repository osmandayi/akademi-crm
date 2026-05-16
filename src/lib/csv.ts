import Papa from 'papaparse'
import type { ContactRelation, CsvStudentRow } from '@/domain'

/**
 * CSV import için Türkçe/İngilizce header eşleme.
 * key = bizim alan adı, value = bu alana eşleşebilecek header kelimeleri (lowercased).
 */
const HEADER_PATTERNS: Record<keyof Omit<CsvStudentRow, 'rowIndex'>, string[]> = {
  fullName: ['ad soyad', 'adsoyad', 'ad', 'isim', 'name', 'full name', 'fullname', 'öğrenci', 'ogrenci'],
  grade: ['sınıf', 'sinif', 'grade', 'class'],
  school: ['okul', 'school'],
  source: ['kaynak', 'source', 'nereden'],
  contactName: ['kontak adı', 'kontak adi', 'yakın adı', 'yakin adi', 'kişi', 'kisi', 'contact name', 'contactname', 'iletişim adı', 'iletisim adi'],
  relation: ['yakınlık', 'yakinlik', 'ilişki', 'iliski', 'relation', 'tip', 'tür', 'tur'],
  phone: ['telefon', 'tel', 'phone', 'gsm', 'cep'],
  tags: ['etiket', 'etiketler', 'tags', 'tag'],
}

const RELATION_MAP: Record<string, ContactRelation> = {
  anne: 'mother', mother: 'mother', mom: 'mother', mom_baba: 'mother',
  baba: 'father', father: 'father', dad: 'father',
  abi: 'sibling', abla: 'sibling', kardeş: 'sibling', kardes: 'sibling', sibling: 'sibling',
  kendisi: 'self', kendi: 'self', self: 'self', öğrenci: 'self', ogrenci: 'self',
  vasi: 'guardian', guardian: 'guardian',
  diğer: 'other', diger: 'other', other: 'other',
}

export type CsvFieldName = keyof Omit<CsvStudentRow, 'rowIndex'>
export type ColumnMapping = Partial<Record<CsvFieldName, string>>

export interface ParsedCsv {
  rawHeaders: string[]
  rows: Record<string, string>[]
  detectedMapping: ColumnMapping
  errors: string[]
}

/**
 * Dosyayı parse eder ve header tespiti yapar. Hatalar `errors` içinde.
 *
 * Encoding: UTF-8 zorlanır. Excel'de "CSV UTF-8 (Virgülle ayrılmış) (.csv)" formatıyla
 * kaydedilen dosyalar Türkçe karakterleri korur. Eski "CSV (.csv)" formatı (Windows-1254)
 * yüklenirse karakterler bozulabilir.
 */
export function parseCsvFile(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: 'greedy',
      encoding: 'UTF-8',
      // BOM (﻿) varsa ilk header'a yapışır; header'ları ve değerleri temizle.
      transformHeader: (h) => h.replace(/^﻿/, '').trim(),
      transform: (value) =>
        typeof value === 'string' ? value.replace(/^﻿/, '') : value,
      complete: (result) => {
        const rawHeaders = result.meta.fields ?? []
        const rows = result.data
        const errors = result.errors.slice(0, 5).map((e) => `Satır ${e.row}: ${e.message}`)
        const detectedMapping = detectColumnMapping(rawHeaders)
        resolve({ rawHeaders, rows, detectedMapping, errors })
      },
      error: (err) => reject(err),
    })
  })
}

/** Header listesinden alan → header eşlemesini çıkarır. */
export function detectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {}
  const lowered = headers.map((h) => ({ raw: h, lc: h.toLowerCase().trim() }))

  for (const [field, patterns] of Object.entries(HEADER_PATTERNS) as [
    CsvFieldName,
    string[],
  ][]) {
    // exact match önce, sonra contains
    const exact = lowered.find((h) => patterns.includes(h.lc))
    if (exact) {
      mapping[field] = exact.raw
      continue
    }
    const partial = lowered.find((h) => patterns.some((p) => h.lc.includes(p)))
    if (partial) mapping[field] = partial.raw
  }

  return mapping
}

/** Free-text relation değerini ContactRelation enum'una çevirir. */
export function normalizeRelation(raw: string | undefined): ContactRelation {
  if (!raw) return 'other'
  const lc = raw.toLowerCase().trim()
  return RELATION_MAP[lc] ?? 'other'
}

/** Mapping'i uygulayıp CsvStudentRow[] üretir. */
export function applyMapping(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
): CsvStudentRow[] {
  const result: CsvStudentRow[] = []
  rows.forEach((row, idx) => {
    const get = (field: CsvFieldName): string => {
      const h = mapping[field]
      if (!h) return ''
      return (row[h] ?? '').toString().trim()
    }

    result.push({
      rowIndex: idx + 2, // +2: header satırı + 1-based
      fullName: get('fullName'),
      grade: get('grade') || undefined,
      school: get('school') || undefined,
      source: get('source') || undefined,
      contactName: get('contactName') || get('fullName'),
      relation: normalizeRelation(get('relation')),
      phone: get('phone'),
      tags: get('tags') || undefined,
    })
  })
  return result
}

export const REQUIRED_FIELDS: CsvFieldName[] = ['fullName', 'phone']

/** Mapping eksiklerini ve veri eksiklerini tespit eder. */
export function validatePreview(
  mapping: ColumnMapping,
  mappedRows: CsvStudentRow[],
): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []

  for (const field of REQUIRED_FIELDS) {
    if (!mapping[field]) {
      errors.push(`Zorunlu alan eşlenmedi: ${field}`)
    }
  }

  const missingPhone = mappedRows.filter((r) => !r.phone).length
  const missingName = mappedRows.filter((r) => !r.fullName).length
  if (missingPhone > 0) warnings.push(`${missingPhone} satırda telefon boş.`)
  if (missingName > 0) warnings.push(`${missingName} satırda ad soyad boş.`)

  return { errors, warnings }
}

/** Örnek CSV template'i indirme için string olarak üretir. */
export function buildSampleCsv(): string {
  const headers = ['fullName', 'grade', 'school', 'source', 'contactName', 'relation', 'phone', 'tags']
  const rows = [
    ['Ayşe Demir', '11', 'Atatürk Lisesi', 'Reklam', 'Fatma Demir', 'mother', '+90 532 111 22 33', 'yks, matematik'],
    ['Mehmet Yılmaz', '12', 'Fen Lisesi', 'Referans', 'Mehmet Yılmaz', 'self', '+90 533 222 33 44', 'yks'],
    ['Zeynep Kaya', '10', 'Cumhuriyet Lisesi', 'Walk-in', 'Ali Kaya', 'father', '+90 534 333 44 55', ''],
  ]
  return Papa.unparse({ fields: headers, data: rows })
}

/**
 * UTF-8 BOM — Excel'in CSV'yi UTF-8 olarak tanıması için gereken işaret.
 * Bu olmadan ş/ğ/ı/ç gibi Türkçe karakterler Windows-1252 olarak yorumlanıp bozulur.
 */
const UTF8_BOM = '﻿'

/** Tarayıcıda dosya indirme tetikler. String içerikler için UTF-8 BOM otomatik eklenir. */
export function downloadAsCsv(filename: string, content: string | Blob) {
  let blob: Blob
  if (typeof content === 'string') {
    // String başında BOM yoksa ekle (idempotent)
    const withBom = content.startsWith(UTF8_BOM) ? content : UTF8_BOM + content
    blob = new Blob([withBom], { type: 'text/csv;charset=utf-8' })
  } else {
    // Blob backend'den geliyor; BOM'u kendisi eklemiş olmalı
    blob = content
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
