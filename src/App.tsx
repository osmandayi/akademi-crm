import { useEffect, useRef } from 'react'
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Toaster } from 'sonner'
import { AppRouter } from '@/routes'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { DevPanel } from '@/components/DevPanel'
import { useApplyTheme, useResolvedTheme } from '@/hooks/useTheme'
import { useAuthStore } from '@/store/authStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function ThemeApplier({ children }: { children: React.ReactNode }) {
  useApplyTheme()
  return <>{children}</>
}

function ThemedToaster() {
  const theme = useResolvedTheme()
  return <Toaster position="top-right" richColors closeButton theme={theme} />
}

/**
 * Aynı tarayıcıda kullanıcı değişirse (logout → login veya direkt user switch)
 * önceki kullanıcının cache'ini temizle. RBAC scope'lu query'lerin yeni user'a sızmasını önler.
 */
function QueryCacheUserGuard() {
  const userId = useAuthStore((s) => s.user?.id ?? null)
  const qc = useQueryClient()
  const lastUserId = useRef<string | null>(userId)
  useEffect(() => {
    if (lastUserId.current !== userId) {
      qc.clear()
      lastUserId.current = userId
    }
  }, [userId, qc])
  return null
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeApplier>
          <QueryCacheUserGuard />
          <AppRouter />
          <ThemedToaster />
          <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
          <DevPanel />
        </ThemeApplier>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
