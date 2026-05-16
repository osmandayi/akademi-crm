import type { ConfigEntry, ConfigKey, ConfigSnapshot } from '@/domain'
import { CONFIG_KEYS, DEFAULT_CONFIG } from '@/domain/config'
import type { MockDb } from '../storage'
import { nowIso } from './helpers'

export function listConfig(db: MockDb): ConfigEntry[] {
  // Eksik anahtarları default ile doldurup döndür
  const byKey = new Map(db.config.map((c) => [c.key, c]))
  return CONFIG_KEYS.map(
    (key) =>
      byKey.get(key) ?? {
        key,
        value: DEFAULT_CONFIG[key],
        updatedAt: nowIso(),
        updatedBy: 'system',
      },
  )
}

export function getConfigSnapshot(db: MockDb): ConfigSnapshot {
  const snapshot = { ...DEFAULT_CONFIG }
  for (const c of db.config) {
    snapshot[c.key] = c.value
  }
  return snapshot
}

export function updateConfig(
  db: MockDb,
  key: ConfigKey,
  value: number,
  updatedBy: string,
): ConfigEntry {
  const existing = db.config.find((c) => c.key === key)
  if (existing) {
    existing.value = value
    existing.updatedAt = nowIso()
    existing.updatedBy = updatedBy
    return existing
  }
  const entry: ConfigEntry = { key, value, updatedAt: nowIso(), updatedBy }
  db.config.push(entry)
  return entry
}
