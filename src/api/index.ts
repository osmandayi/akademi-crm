import type { ApiClient } from './client'
import type { User } from '@/domain'
import { createMockClient } from './mock/mockClient'

/**
 * Mevcut oturum sahibi kullanıcıyı döndüren bir getter ile API istemcisi oluşturur.
 *
 * Şu an: mock implementation (in-memory + localStorage).
 * İleride: VITE_API_MODE=http olduğunda createHttpClient'a swap edilecek.
 * Bileşenler/hook'lar bu değişimden etkilenmez — interface aynı.
 */
export function createApiClient(getCurrentUser: () => User | null): ApiClient {
  const mode = import.meta.env.VITE_API_MODE ?? 'mock'
  if (mode === 'http') {
    // TODO: Faz N+1 — NestJS backend için createHttpClient implementasyonu
    throw new Error('HTTP client henüz implement edilmedi. VITE_API_MODE=mock kullanın.')
  }
  return createMockClient({ getCurrentUser })
}

export type { ApiClient } from './client'
export * from './errors'
