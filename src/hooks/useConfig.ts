import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/clientInstance'
import { DEFAULT_CONFIG, type ConfigSnapshot } from '@/domain/config'

export function useConfigSnapshot(): ConfigSnapshot {
  const { data } = useQuery({
    queryKey: ['config'],
    queryFn: () => apiClient.config.getAll(),
    staleTime: 5 * 60_000,
  })

  if (!data) return DEFAULT_CONFIG

  const snapshot = { ...DEFAULT_CONFIG }
  for (const entry of data) {
    snapshot[entry.key] = entry.value
  }
  return snapshot
}
