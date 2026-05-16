import { useEffect, useState } from 'react'
import {
  readSystemTheme,
  resolveTheme,
  useThemeStore,
  type ResolvedTheme,
  type ThemePreference,
} from '@/store/themeStore'

/**
 * Geçerli (resolved) temayı döner.
 * - Preference 'system' ise OS değişimlerini canlı dinler
 * - Preference 'light'/'dark' ise sabit
 */
export function useResolvedTheme(): ResolvedTheme {
  const preference = useThemeStore((s) => s.preference)
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => readSystemTheme())

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  if (preference === 'system') return systemTheme
  return preference
}

export function useThemePreference(): {
  preference: ThemePreference
  resolved: ResolvedTheme
  setPreference: (next: ThemePreference) => void
} {
  const preference = useThemeStore((s) => s.preference)
  const setPreference = useThemeStore((s) => s.setPreference)
  const resolved = useResolvedTheme()
  return { preference, resolved, setPreference }
}

/** Resolved temayı <html> üzerine class olarak uygular. */
export function useApplyTheme() {
  const resolved = useResolvedTheme()
  useEffect(() => {
    const root = document.documentElement
    if (resolved === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    // <meta name="color-scheme"> de güncellensin (form/scrollbar default'ları için)
    root.style.colorScheme = resolved
  }, [resolved])
}

export { resolveTheme }
