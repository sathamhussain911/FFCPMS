// All real pages — M1 through M7
export { DashboardPage }     from '@/pages/DashboardPage'
export { RequestsListPage as RequestsPage } from '@/pages/RequestsListPage'
export { NewRequestPage }    from '@/pages/NewRequestPage'
export { RequestDetailPage } from '@/pages/RequestDetailPage'
export { ApprovalsPage }     from '@/pages/ApprovalsPage'
export { QuotationsPage }    from '@/pages/QuotationsPage'
export { OrdersPage }        from '@/pages/OrdersPage'
export { DeliveriesPage }    from '@/pages/DeliveriesPage'
export { ReportsPage }       from '@/pages/ReportsPage'
export { UsersPage }         from '@/pages/UsersPage'
export { SettingsPage }      from '@/pages/SettingsPage'

// 404
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'
export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center">
      <p className="text-7xl font-display font-bold text-brand-border">404</p>
      <h2 className="font-display text-xl font-bold text-brand-dark">Page Not Found</h2>
      <p className="text-brand-muted text-sm">The page you are looking for does not exist.</p>
      <Link to="/dashboard"><Button variant="outline">Back to Dashboard</Button></Link>
    </div>
  )
}
