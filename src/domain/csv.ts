import type { ContactRelation } from './contact'

export interface CsvStudentRow {
  fullName: string
  grade?: string
  school?: string
  source?: string
  contactName: string
  relation: ContactRelation
  phone: string
  tags?: string
  rowIndex: number
}

export interface CsvImportReport {
  total: number
  inserted: number
  duplicates: number
  blacklisted: number
  invalid: number
  duplicateRows: { rowIndex: number; phone: string }[]
  blacklistedRows: { rowIndex: number; phone: string; reason: string }[]
  invalidRows: { rowIndex: number; error: string }[]
}
