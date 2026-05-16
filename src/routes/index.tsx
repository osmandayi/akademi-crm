import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { ProtectedRoute } from './ProtectedRoute'

const LoginPage = lazy(() => import('@/features/auth/LoginPage'))
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'))
const StudentListPage = lazy(() => import('@/features/students/StudentListPage'))
const StudentDetailPage = lazy(() => import('@/features/students/StudentDetailPage'))
const BlacklistPage = lazy(() => import('@/features/blacklist/BlacklistPage'))
const ConfigPage = lazy(() => import('@/features/admin/ConfigPage'))
const UsersPage = lazy(() => import('@/features/admin/UsersPage'))
const AuditLogPage = lazy(() => import('@/features/admin/AuditLogPage'))
const CsvPage = lazy(() => import('@/features/csv/CsvPage'))
const ForbiddenPage = lazy(() => import('./ForbiddenPage'))
const NotFoundPage = lazy(() => import('./NotFoundPage'))

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
      Yükleniyor…
    </div>
  )
}

const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <Suspense fallback={<PageFallback />}>
        <LoginPage />
      </Suspense>
    ),
  },
  {
    path: '/forbidden',
    element: (
      <Suspense fallback={<PageFallback />}>
        <ForbiddenPage />
      </Suspense>
    ),
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <Layout />,
        children: [
          {
            path: '/',
            element: (
              <Suspense fallback={<PageFallback />}>
                <DashboardPage />
              </Suspense>
            ),
          },
          {
            path: '/students',
            element: (
              <Suspense fallback={<PageFallback />}>
                <StudentListPage />
              </Suspense>
            ),
          },
          {
            path: '/students/:id',
            element: (
              <Suspense fallback={<PageFallback />}>
                <StudentDetailPage />
              </Suspense>
            ),
          },
          {
            element: <ProtectedRoute roles={['admin']} />,
            children: [
              {
                path: '/blacklist',
                element: (
                  <Suspense fallback={<PageFallback />}>
                    <BlacklistPage />
                  </Suspense>
                ),
              },
              {
                path: '/csv',
                element: (
                  <Suspense fallback={<PageFallback />}>
                    <CsvPage />
                  </Suspense>
                ),
              },
              {
                path: '/admin/users',
                element: (
                  <Suspense fallback={<PageFallback />}>
                    <UsersPage />
                  </Suspense>
                ),
              },
              {
                path: '/admin/config',
                element: (
                  <Suspense fallback={<PageFallback />}>
                    <ConfigPage />
                  </Suspense>
                ),
              },
              {
                path: '/admin/audit',
                element: (
                  <Suspense fallback={<PageFallback />}>
                    <AuditLogPage />
                  </Suspense>
                ),
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: (
      <Suspense fallback={<PageFallback />}>
        <NotFoundPage />
      </Suspense>
    ),
  },
  {
    // Erişilemez ama type için: hiçbir eşleşme olmazsa Navigate
    path: '/_fallback',
    element: <Navigate to="/" replace />,
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
