import { createApiClient } from '@/api'
import { useAuthStore } from '@/store/authStore'

/**
 * Tek bir ApiClient instance — store'dan her zaman güncel kullanıcıyı okur.
 * Bileşenler, hook'lar ve store'lar bu instance üzerinden konuşur.
 * Backend'e geçişte sadece createApiClient'ın iç implementasyonu değişir.
 */
export const apiClient = createApiClient(() => useAuthStore.getState().user)
