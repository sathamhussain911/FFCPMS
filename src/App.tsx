import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useEffect } from 'react'
import { useAuthStore } from '@/hooks/useAuth'
import { ProtectedRoute, PublicRoute } from '@/components/auth/RouteGuard'
import { LoginPage } from '@/pages/LoginPage'
import {
  DashboardPage, RequestsPage, NewRequestPage, RequestDetailPage,
  ApprovalsPage, QuotationsPage, OrdersPage, DeliveriesPage,
  ReportsPage, UsersPage, SettingsPage, NotFoundPage,
} from '@/pages/index'

export default function App() {
  const { loadUser } = useAuthStore()
  useEffect(() => { loadUser() }, [loadUser])

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSize: '14px', fontWeight: 500,
            borderRadius: '10px', border: '1px solid #d4e8c2',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          },
          success: { iconTheme: { primary: '#5BA829', secondary: '#fff' }, style: { background: '#f7fbf2', color: '#1a2e0e' } },
          error:   { iconTheme: { primary: '#dc2626', secondary: '#fff' }, style: { background: '#fff5f5', color: '#7f1d1d' } },
        }}
      />
      <Routes>
        {/* Public */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard"           element={<DashboardPage />} />
          <Route path="/requests"            element={<RequestsPage />} />
          <Route path="/requests/new"        element={<NewRequestPage />} />
          <Route path="/requests/:id"        element={<RequestDetailPage />} />
          <Route path="/requests/:id/edit"   element={<NewRequestPage />} />
          <Route path="/approvals"           element={<ApprovalsPage />} />
          <Route path="/quotations"          element={<QuotationsPage />} />
          <Route path="/orders"              element={<OrdersPage />} />
          <Route path="/deliveries"          element={<DeliveriesPage />} />
          <Route path="/reports"             element={<ReportsPage />} />
          <Route path="/users"               element={<UsersPage />} />
          <Route path="/settings/*"          element={<SettingsPage />} />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
