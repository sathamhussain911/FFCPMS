import { Link } from 'react-router-dom'
import {
  Truck, CheckCircle2, Clock, AlertTriangle,
  AlertCircle, Package, ArrowRight, CalendarCheck,
} from 'lucide-react'
import { useDeliveriesQueue } from '@/hooks/useOrders'
import { useAuthStore } from '@/hooks/useAuth'
import {
  PriorityBadge, StatusBadge, Button,
  PageLoader, EmptyState, Alert,
} from '@/components/ui'
import { formatAED, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

// ─── Delivery card ────────────────────────────────────────────────────────────
function DeliveryCard({ pr }: { pr: PurchaseRequest }) {
  const isIssue = pr.status === 'delivery_issue'
  const selectedQ = pr.quotations.find(q => q.id === pr.selected_quotation_id)

  return (
    <Link to={`/requests/${pr.id}`}>
      <div className={cn(
        'card hover:shadow-md transition-all hover:-translate-y-0.5',
        isIssue ? 'border-red-300' : 'border-accent-orange/40',
      )}>
        <div className="card-body">
          <div className="flex items-start gap-4">
            <div className={cn(
              'w-1 self-stretch rounded-full flex-shrink-0',
              isIssue ? 'bg-red-400' :
              pr.priority === 'urgent' ? 'bg-red-400' :
              pr.priority === 'high'   ? 'bg-orange-400' : 'bg-blue-300',
            )} />

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <span className="font-mono text-xs text-brand-muted">{pr.pr_number}</span>
                    {pr.po_number && (
                      <span className="font-mono text-xs text-brand-logo font-bold">{pr.po_number}</span>
                    )}
                    <StatusBadge status={pr.status} />
                  </div>
                  <p className="font-bold text-brand-dark text-base">{pr.title}</p>
                  <p className="text-xs text-brand-muted">{pr.department} · {pr.requester?.full_name ?? '—'}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-brand-muted">Order Value</p>
                  <p className="font-bold text-brand-dark">{formatAED(selectedQ?.total_amount ?? pr.total_estimated)}</p>
                </div>
              </div>

              {/* Delivery info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                {[
                  ['Delivered',    formatDate(pr.delivery_date ?? '')],
                  ['DN Ref',       pr.delivery_note_ref ?? 'N/A'],
                  ['Vendor',       selectedQ?.vendor_name ?? '—'],
                  ['Type',
                    pr.delivery_status === 'full'    ? '✅ Full' :
                    pr.delivery_status === 'partial' ? '⚠ Partial' : '—'
                  ],
                ].map(([k, v]) => (
                  <div key={k} className="bg-brand-bg rounded-lg px-2.5 py-2">
                    <p className="text-[10px] text-brand-muted font-semibold uppercase tracking-wide">{k}</p>
                    <p className="text-xs font-bold text-brand-dark truncate">{v}</p>
                  </div>
                ))}
              </div>

              {/* Discrepancy note */}
              {pr.delivery_discrepancy && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-3">
                  📋 {pr.delivery_discrepancy}
                </p>
              )}

              {/* Issue note */}
              {isIssue && pr.ack_note && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">
                  ⚠ Issue reported: {pr.ack_note}
                </p>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-brand-border">
                <span className={cn(
                  'text-xs font-semibold flex items-center gap-1.5',
                  isIssue ? 'text-red-600' : 'text-accent-orange',
                )}>
                  {isIssue
                    ? <><AlertCircle size={13} /> Issue under review</>
                    : <><Clock size={13} /> Awaiting requester acknowledgement</>
                  }
                </span>
                <ArrowRight size={15} className="text-brand-muted" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

// ─── Main Deliveries page ─────────────────────────────────────────────────────
export function DeliveriesPage() {
  const { user } = useAuthStore()
  const { deliveries, isLoading, error, refetch } = useDeliveriesQueue()

  if (user?.role !== 'purchase_department' && user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="Access Denied">
          This page is only accessible to the Purchase Department.
        </Alert>
      </div>
    )
  }

  if (isLoading) return <PageLoader message="Loading deliveries..." />

  const pendingAck = deliveries.filter(p => p.status === 'pending_ack')
  const issues     = deliveries.filter(p => p.status === 'delivery_issue')

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deliveries</h1>
        <p className="page-subtitle">
          {deliveries.length} record{deliveries.length !== 1 ? 's' : ''} — awaiting acknowledgement or under review
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Awaiting Acknowledgement', value: pendingAck.length,  color: '#F5A02A', bg: '#fff7ed',   icon: <Clock size={18} /> },
          { label: 'Delivery Issues',          value: issues.length,      color: '#991b1b', bg: '#fee2e2',   icon: <AlertCircle size={18} /> },
          { label: 'Total Delivered',          value: deliveries.length,  color: '#5BA829', bg: '#EDF7E0',   icon: <Truck size={18} /> },
        ].map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: s.bg, color: s.color }}>
              {s.icon}
            </div>
            <div>
              <p className="text-xs text-brand-muted font-semibold uppercase tracking-wide">{s.label}</p>
              <p className="font-display text-2xl font-bold text-brand-dark">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Issues alert */}
      {issues.length > 0 && (
        <Alert type="danger" title={`${issues.length} delivery issue${issues.length !== 1 ? 's' : ''} reported`}>
          Requesters have raised issues with these deliveries. Please investigate and coordinate with the supplier.
        </Alert>
      )}

      {error && (
        <div className="card p-5 text-center mt-4">
          <p className="text-red-500 text-sm mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={refetch}>Retry</Button>
        </div>
      )}

      {deliveries.length === 0 ? (
        <div className="card mt-4">
          <EmptyState
            icon={<CalendarCheck size={40} />}
            title="No pending deliveries"
            description="All delivered items have been acknowledged by requesters."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-6">
          {/* Issues first */}
          {issues.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle size={14} className="text-red-500" />
                <h2 className="font-bold text-sm text-red-700 uppercase tracking-wide">
                  Delivery Issues ({issues.length})
                </h2>
              </div>
              <div className="space-y-3">
                {issues.map(pr => <DeliveryCard key={pr.id} pr={pr} />)}
              </div>
            </div>
          )}

          {/* Pending acknowledgement */}
          {pendingAck.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Clock size={14} className="text-accent-orange" />
                <h2 className="font-bold text-sm text-brand-dark uppercase tracking-wide">
                  Awaiting Acknowledgement ({pendingAck.length})
                </h2>
              </div>
              <div className="space-y-3">
                {pendingAck
                  .sort((a, b) => new Date(b.delivery_date ?? '').getTime() - new Date(a.delivery_date ?? '').getTime())
                  .map(pr => <DeliveryCard key={pr.id} pr={pr} />)
                }
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
