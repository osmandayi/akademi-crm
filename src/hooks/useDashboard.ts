import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/clientInstance'
import { useAuthStore } from '@/store/authStore'

export function useDashboardSummary() {
  // Cache key user-aware: aynı tarayıcıda farklı kullanıcılarla login olunduğunda
  // eski kullanıcının özeti cache'ten gösterilmesin.
  const userId = useAuthStore((s) => s.user?.id ?? 'anon')
  return useQuery({
    queryKey: ['dashboard', 'summary', userId],
    queryFn: () => apiClient.dashboard.summary(),
    staleTime: 60_000,
    enabled: userId !== 'anon',
  })
}
