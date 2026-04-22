import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/hooks/useAuth'
import { AppLayout } from '@/components/layout/AppLayout'
import { PageLoader } from '@/components/ui'
import type { UserRole } from '@/types'

// ─── Protected route (requires auth) ─────────────────────────────────────────
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-bg">
        <PageLoader message="Loading your workspace..." />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  )
}

// ─── Role guard ───────────────────────────────────────────────────────────────
interface RoleGuardProps {
  allowedRoles: UserRole[]
  children: React.ReactNode
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user } = useAuthStore()
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center">
          <span className="text-3xl">🚫</span>
        </div>
        <div className="text-center">
          <h3 className="font-display text-lg font-bold text-brand-dark">Access Denied</h3>
          <p className="text-sm text-brand-muted mt-1">
            You don't have permission to access this page.
          </p>
        </div>
      </div>
    )
  }
  return <>{children}</>
}

// ─── Public route (redirect if already logged in) ─────────────────────────────
export function PublicRoute() {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-bg">
        <PageLoader message="Checking session..." />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
