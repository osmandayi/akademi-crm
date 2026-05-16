import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

interface ThemeState {
  /** Kullanıcının seçimi — sistem tercihini takip et veya manuel. */
  preference: ThemePreference
  setPreference: (next: ThemePreference) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      preference: 'system',
      setPreference(next) {
        set({ preference: next })
      },
    }),
    {
      name: 'akademi_crm_theme_v1',
    },
  ),
)

/** OS tercihini okur. Test ortamında matchMedia yoksa light döner. */
export function readSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Preference + system'i resolved tema'ya çevirir. */
export function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'system') return readSystemTheme()
  return pref
}
