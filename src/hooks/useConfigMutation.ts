import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ConfigKey } from '@/domain'
import { apiClient } from '@/api/clientInstance'

export function useUpdateConfig() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ key, value }: { key: ConfigKey; value: number }) =>
      apiClient.config.update(key, value),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['config'] })
    },
  })
}
