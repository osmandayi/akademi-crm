import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/domain'
import { apiClient } from '@/api/clientInstance'

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<User>
  logout: () => Promise<void>
  setUser: (user: User | null) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      loading: false,
      error: null,
      async login(email, password) {
        set({ loading: true, error: null })
        try {
          const result = await apiClient.auth.login(email, password)
          set({ user: result.user, token: result.token, loading: false, error: null })
          return result.user
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Giriş başarısız'
          set({ loading: false, error: message })
          throw err
        }
      },
      async logout() {
        try {
          await apiClient.auth.logout()
        } catch {
          // logout hatalarını sessizce yut
        }
        set({ user: null, token: null, error: null })
      },
      setUser(user) {
        set({ user })
      },
    }),
    {
      name: 'akademi_crm_auth_v1',
      partialize: (state) => ({ user: state.user, token: state.token }),
    },
  ),
)
