import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/api/clientInstance'

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => apiClient.users.list(),
    staleTime: 5 * 60_000,
  })
}
