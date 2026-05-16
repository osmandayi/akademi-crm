import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ListParams } from '@/domain'
import { apiClient } from '@/api/clientInstance'

const blacklistKeys = {
  all: ['blacklist'] as const,
  list: (params: ListParams) => ['blacklist', 'list', params] as const,
}

export function useBlacklist(params: ListParams) {
  return useQuery({
    queryKey: blacklistKeys.list(params),
    queryFn: () => apiClient.blacklist.list(params),
    placeholderData: (prev) => prev,
  })
}

export function useRemoveBlacklist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiClient.blacklist.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: blacklistKeys.all })
    },
  })
}

export { blacklistKeys }
