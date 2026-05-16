import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { BadgeColorMap, ColorValue } from '@/domain'
import { DEFAULT_BADGE_COLORS } from '@/domain/appearance'
import { apiClient } from '@/api/clientInstance'

type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T

const KEY = ['appearance'] as const

export function useAppearance(): BadgeColorMap {
  const { data } = useQuery({
    queryKey: KEY,
    queryFn: () => apiClient.appearance.get(),
    staleTime: 5 * 60_000,
  })
  return data ?? DEFAULT_BADGE_COLORS
}

export function useRolePalette(role: keyof BadgeColorMap['roles']): ColorValue {
  const appearance = useAppearance()
  return appearance.roles[role] ?? DEFAULT_BADGE_COLORS.roles[role]
}

export function useActionPalette(action: keyof BadgeColorMap['actions']): ColorValue {
  const appearance = useAppearance()
  return appearance.actions[action] ?? DEFAULT_BADGE_COLORS.actions[action]
}

export function useUpdateAppearance() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: DeepPartial<BadgeColorMap>) => apiClient.appearance.update(patch),
    onSuccess: (data) => {
      qc.setQueryData(KEY, data)
    },
  })
}
