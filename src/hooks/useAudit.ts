import { useQuery } from '@tanstack/react-query'
import type { ListParams } from '@/domain'
import { apiClient } from '@/api/clientInstance'

export function useAuditLogs(params: ListParams) {
  return useQuery({
    queryKey: ['audit', 'list', params],
    queryFn: () => apiClient.audit.list(params),
    placeholderData: (prev) => prev,
  })
}
