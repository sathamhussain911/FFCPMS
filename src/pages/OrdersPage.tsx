import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingCart, Eye, CheckCircle2, Clock,
  AlertTriangle, Truck, ArrowRight, Package,
  FileText, DollarSign,
} from 'lucide-react'
import { useOrdersQueue } from '@/hooks/useOrders'
import { useAuthStore } from '@/hooks/useAuth'
import {
  PriorityBadge, StatusBadge, Button,
  PageLoader, EmptyState, Alert,
} from '@/components/ui'
import { formatAED, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

// ─── Order card ───────────────────────────────────────────────────────────────
function OrderCard({ pr }: { pr: PurchaseRequest }) {
  const selectedQ   = pr.quotations.find(q => q.id === pr.selected_quotation_id)
  const isOverdue   = pr.required_by && new Date(pr.required_by) < new Date()
  const needsAction = !pr.supplier_reference && !pr.order_placed_at

  return (
    <Link to={`/requests/${pr.id}`}>
      <div className={cn(
        'card hover:shadow-md transition-all duration-200 hover:-translate-y-0.5',
        needsAction   && 'border-brand-logo/40',
        isOverdue     && !needsAction && 'border-accent-orange/50',
      )}>
        <div className="card-body">
          <div className="flex items-start gap-4">
            {/* Priority bar */}
            <div className={cn(
              'w-1 self-stretch rounded-full flex-shrink-0',
              pr.priority === 'urgent' ? 'bg-red-400' :
              pr.priority === 'high'   ? 'bg-orange-400' :
              pr.priority === 'medium' ? 'bg-blue-400' : 'bg-gray-300',
            )} />

            <div className="flex-1 min-w-0">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-mono text-xs text-brand-muted">{pr.pr_number}</span>
                    {pr.po_number && (
                      <span className="font-mono text-xs text-brand-logo font-bold">{pr.po_number}</span>
                    )}
                    <PriorityBadge priority={pr.priority} />
                    {needsAction && (
                      <span className="badge bg-brand-light text-brand-logo text-[10px]">
                        ⚡ Action Needed
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-brand-dark text-base">{pr.title}</p>
                  <p className="text-xs text-brand-muted">
                    {pr.department} · {pr.requester?.full_name ?? '—'}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-brand-muted">Order Value</p>
                  <p className="font-bold text-brand-dark text-lg">
                    {formatAED(selectedQ?.total_amount ?? pr.total_estimated)}
                  </p>
                </div>
              </div>

              {/* Vendor details */}
              {selectedQ && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                  {[
                    ['Vendor',       selectedQ.vendor_name],
                    ['Contact',      selectedQ.vendor_contact],
                    ['Lead Time',    selectedQ.delivery_lead_time],
                    ['Payment',      selectedQ.payment_terms],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-brand-bg rounded-lg px-2.5 py-2">
                      <p className="text-[10px] text-brand-muted font-semibold uppercase tracking-wide">{k}</p>
                      <p className="text-xs font-bold text-brand-dark truncate">{v}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Dates row */}
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {pr.order_placed_at && (
                  <div className="flex items-center gap-1">
                    <ShoppingCart size={11} className="text-brand-logo" />
                    <span className="text-brand-muted">Approved:</span>
                    <span className="font-semibold text-brand-dark">{formatDate(pr.order_placed_at)}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Clock size={11} className={isOverdue ? 'text-red-500' : 'text-brand-muted'} />
                  <span className="text-brand-muted">Required by:</span>
                  <span className={cn(
                    'font-semibold',
                    isOverdue ? 'text-red-500' : 'text-brand-dark'
                  )}>
                    {formatDate(pr.required_by)}
                    {isOverdue && ' ⚠ Overdue'}
                  </span>
                </div>
                {pr.supplier_reference && (
                  <div className="flex items-center gap-1">
                    <FileText size={11} className="text-brand-muted" />
                    <span className="text-brand-muted">Supplier Ref:</span>
                    <span className="font-mono font-semibold text-brand-dark">{pr.supplier_reference}</span>
                  </div>
                )}
              </div>

              {/* Status indicator */}
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-brand-border">
                <div className="flex items-center gap-2">
                  {needsAction ? (
                    <span className="text-xs font-semibold text-brand-logo flex items-center gap-1.5">
                      <ShoppingCart size={13} />
                      Place order with supplier
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-blue-600 flex items-center gap-1.5">
                      <Truck size={13} />
                      Order placed — awaiting delivery
                    </span>
                  )}
                </div>
                <ArrowRight size={15} className="text-brand-muted" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

// ─── Main Orders page ─────────────────────────────────────────────────────────
export function OrdersPage() {
  const { user } = useAuthStore()
  const { queue, isLoading, error, refetch } = useOrdersQueue()

  if (user?.role !== 'purchase_department' && user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="Access Denied">
          This page is only accessible to the Purchase Department.
        </Alert>
      </div>
    )
  }

  if (isLoading) return <PageLoader message="Loading orders queue..." />

  const needsAction   = queue.filter(p => !p.supplier_reference && !p.order_placed_at)
  const awaitDelivery = queue.filter(p => p.supplier_reference || p.order_placed_at)
  const overdueCount  = queue.filter(p => p.required_by && new Date(p.required_by) < new Date()).length
  const totalValue    = queue.reduce((s, p) => {
    const q = p.quotations.find(q => q.id === p.selected_quotation_id)
    return s + (q?.total_amount ?? p.total_estimated)
  }, 0)

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Orders Queue</h1>
        <p className="page-subtitle">
          {queue.length} active order{queue.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Active',    value: queue.length,           color: '#2563eb', bg: '#dbeafe',   icon: <Package size={18} /> },
          { label: 'Needs Ordering',  value: needsAction.length,     color: '#5BA829', bg: '#EDF7E0',   icon: <ShoppingCart size={18} /> },
          { label: 'Awaiting Delivery',value: awaitDelivery.length,  color: '#F5A02A', bg: '#fff7ed',   icon: <Truck size={18} /> },
          { label: 'Total Value (AED)',value: formatAED(totalValue),  color: '#065f46', bg: '#d1fae5',   icon: <DollarSign size={18} /> },
        ].map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: s.bg, color: s.color }}>
              {s.icon}
            </div>
            <div>
              <p className="text-xs text-brand-muted font-semibold uppercase tracking-wide">{s.label}</p>
              <p className="font-display text-xl font-bold text-brand-dark">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Overdue alert */}
      {overdueCount > 0 && (
        <Alert type="warning" title={`${overdueCount} overdue order${overdueCount !== 1 ? 's' : ''}`}>
          Some orders have passed their required-by date. Please follow up with suppliers immediately.
        </Alert>
      )}

      {/* Error */}
      {error && (
        <div className="card p-5 text-center mt-4">
          <p className="text-red-500 text-sm mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={refetch}>Retry</Button>
        </div>
      )}

      {/* Queue sections */}
      {queue.length === 0 ? (
        <div className="card mt-4">
          <EmptyState
            icon={<ShoppingCart size={40} />}
            title="No active orders"
            description="All purchase orders have been placed and are progressing normally."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-6">
          {/* Needs action first */}
          {needsAction.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 bg-brand-logo rounded-full animate-pulse" />
                <h2 className="font-bold text-sm text-brand-dark uppercase tracking-wide">
                  Needs Ordering ({needsAction.length})
                </h2>
              </div>
              <div className="space-y-3">
                {needsAction
                  .sort((a, b) => {
                    const p = { urgent: 4, high: 3, medium: 2, low: 1 }
                    return p[b.priority] - p[a.priority]
                  })
                  .map(pr => <OrderCard key={pr.id} pr={pr} />)
                }
              </div>
            </div>
          )}

          {/* Awaiting delivery */}
          {awaitDelivery.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Truck size={14} className="text-blue-500" />
                <h2 className="font-bold text-sm text-brand-dark uppercase tracking-wide">
                  Awaiting Delivery ({awaitDelivery.length})
                </h2>
              </div>
              <div className="space-y-3">
                {awaitDelivery
                  .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
                  .map(pr => <OrderCard key={pr.id} pr={pr} />)
                }
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
