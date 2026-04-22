import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ClipboardList, Eye, CheckCircle2, Clock,
  AlertTriangle, ChevronRight, Filter,
  ThumbsUp, ThumbsDown, ArrowRight,
} from 'lucide-react'
import { useApprovalQueue } from '@/hooks/useApprovals'
import { useApprovalActions } from '@/hooks/useApprovals'
import { useAuthStore } from '@/hooks/useAuth'
import {
  StatusBadge, PriorityBadge, Button,
  PageLoader, EmptyState, Alert,
} from '@/components/ui'
import { ApprovalActionPanel } from '@/components/approvals/ApprovalActionPanel'
import { formatAED, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

// ─── Quick-action row ─────────────────────────────────────────────────────────
function ApprovalRow({
  pr, onActionComplete,
}: { pr: PurchaseRequest; onActionComplete: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const isSecondApproval = pr.status === 'pending_manager_2'

  return (
    <div className={cn(
      'border border-brand-border rounded-xl overflow-hidden transition-shadow',
      isSecondApproval ? 'border-accent-orange/40' : 'border-brand-border',
    )}>
      {/* Header row */}
      <div
        className="flex items-center gap-4 px-5 py-4 bg-white cursor-pointer hover:bg-brand-bg/60 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        {/* Priority indicator */}
        <div className={cn(
          'w-1 self-stretch rounded-full flex-shrink-0',
          pr.priority === 'urgent' ? 'bg-red-400' :
          pr.priority === 'high'   ? 'bg-orange-400' :
          pr.priority === 'medium' ? 'bg-blue-400' : 'bg-gray-300'
        )} />

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-0.5">
            <span className="font-mono text-xs text-brand-muted">{pr.pr_number}</span>
            <StatusBadge status={pr.status} />
            {isSecondApproval && (
              <span className="badge bg-accent-orange/10 text-accent-dark text-[10px]">
                ⚡ Second Approval
              </span>
            )}
          </div>
          <p className="font-bold text-brand-dark text-sm truncate">{pr.title}</p>
          <p className="text-xs text-brand-muted mt-0.5">
            {pr.department} · by {pr.requester?.full_name ?? '—'} · {formatDate(pr.created_at)}
          </p>
        </div>

        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-brand-muted">Est. Value</p>
            <p className="font-bold text-brand-dark text-sm">{formatAED(pr.total_estimated)}</p>
          </div>
          <PriorityBadge priority={pr.priority} />
          <ChevronRight
            size={16}
            className={cn('text-brand-muted transition-transform', expanded && 'rotate-90')}
          />
        </div>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-brand-border bg-brand-bg/50 p-5 animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Summary */}
            <div className="lg:col-span-2 space-y-4">
              <div>
                <p className="text-xs font-bold text-brand-muted uppercase tracking-wide mb-1">Justification</p>
                <p className="text-sm text-brand-dark leading-relaxed">{pr.justification}</p>
              </div>
              {pr.notes && (
                <div>
                  <p className="text-xs font-bold text-brand-muted uppercase tracking-wide mb-1">Notes</p>
                  <p className="text-sm text-brand-muted">{pr.notes}</p>
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-brand-muted uppercase tracking-wide mb-2">Items ({pr.items.length})</p>
                <div className="space-y-1.5">
                  {pr.items.slice(0, 4).map((item, i) => (
                    <div key={item.id} className="flex items-center justify-between text-xs bg-white rounded-lg px-3 py-2 border border-brand-border">
                      <span className="font-semibold text-brand-dark">{item.name}</span>
                      <span className="text-brand-muted ml-2">{item.quantity} {item.unit} × AED {item.estimated_unit_price.toLocaleString()} = <strong className="text-brand-dark">{formatAED(item.total_estimated)}</strong></span>
                    </div>
                  ))}
                  {pr.items.length > 4 && (
                    <p className="text-xs text-brand-muted pl-1">+{pr.items.length - 4} more items — <Link to={`/requests/${pr.id}`} className="text-brand-logo hover:underline">view all</Link></p>
                  )}
                </div>
              </div>
              {/* Required by */}
              <div className="flex items-center gap-2 text-xs">
                <Clock size={13} className="text-brand-muted" />
                <span className="text-brand-muted">Required by:</span>
                <span className={cn(
                  'font-semibold',
                  pr.required_by && new Date(pr.required_by) < new Date() ? 'text-red-500' : 'text-brand-dark'
                )}>
                  {formatDate(pr.required_by)}
                </span>
              </div>

              {/* For second approval — show selected quotation */}
              {isSecondApproval && pr.selected_quotation_id && (
                <div>
                  <p className="text-xs font-bold text-brand-muted uppercase tracking-wide mb-2">Requester's Quotation Selection</p>
                  {(() => {
                    const selectedQ = pr.quotations.find(q => q.id === pr.selected_quotation_id)
                    if (!selectedQ) return null
                    return (
                      <div className="bg-brand-light border border-brand-border rounded-lg p-3 text-xs space-y-1.5">
                        <div className="flex justify-between"><span className="text-brand-muted">Vendor</span><span className="font-bold">{selectedQ.vendor_name}</span></div>
                        <div className="flex justify-between"><span className="text-brand-muted">Total Amount</span><span className="font-bold text-brand-dark">AED {selectedQ.total_amount.toLocaleString()}</span></div>
                        <div className="flex justify-between"><span className="text-brand-muted">Lead Time</span><span className="font-semibold">{selectedQ.delivery_lead_time}</span></div>
                        <div className="flex justify-between"><span className="text-brand-muted">Payment</span><span className="font-semibold">{selectedQ.payment_terms}</span></div>
                        {pr.selection_reason && (
                          <p className="text-brand-muted italic mt-1 pt-1 border-t border-brand-border">"{pr.selection_reason}"</p>
                        )}
                      </div>
                    )
                  })()}
                </div>
              )}
            </div>

            {/* Action panel */}
            <div>
              <ApprovalActionPanel
                pr={pr}
                viewerRole="line_manager"
                viewerId={pr.manager_id}
                onActionComplete={onActionComplete}
              />
              <Link to={`/requests/${pr.id}`} className="block mt-3">
                <Button variant="outline" className="w-full justify-center" size="sm" leftIcon={<Eye size={13} />}>
                  View Full Request
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main approvals page ──────────────────────────────────────────────────────
export function ApprovalsPage() {
  const { user } = useAuthStore()
  const { queue, isLoading, error, refetch } = useApprovalQueue()
  const [filter, setFilter] = useState<'all' | 'first' | 'second'>('all')

  if (user?.role !== 'line_manager' && user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="Access Denied">
          This page is only accessible to Line Managers.
        </Alert>
      </div>
    )
  }

  if (isLoading) return <PageLoader message="Loading approval queue..." />

  const firstApprovals  = queue.filter(p => p.status === 'pending_manager_1')
  const secondApprovals = queue.filter(p => p.status === 'pending_manager_2')
  const filtered =
    filter === 'first'  ? firstApprovals  :
    filter === 'second' ? secondApprovals : queue

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="page-header mb-0">
          <h1 className="page-title">Pending Approvals</h1>
          <p className="page-subtitle">
            {queue.length} request{queue.length !== 1 ? 's' : ''} awaiting your decision
          </p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          {
            label: 'Total Pending',
            value: queue.length,
            icon: <ClipboardList size={18} />,
            color: '#F5A02A',
            bg: '#fff7ed',
          },
          {
            label: 'First Approvals',
            value: firstApprovals.length,
            icon: <ThumbsUp size={18} />,
            color: '#2563eb',
            bg: '#dbeafe',
          },
          {
            label: 'Second Approvals',
            value: secondApprovals.length,
            icon: <CheckCircle2 size={18} />,
            color: '#5BA829',
            bg: '#EDF7E0',
          },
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

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5">
        {[
          { key: 'all',    label: 'All Pending',       count: queue.length },
          { key: 'first',  label: 'First Approval',    count: firstApprovals.length },
          { key: 'second', label: 'Second Approval',   count: secondApprovals.length },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key as typeof filter)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all',
              filter === tab.key
                ? 'bg-brand-logo text-white border-brand-logo shadow-sm'
                : 'bg-white text-brand-muted border-brand-border hover:border-brand-logo hover:text-brand-logo'
            )}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className={cn(
                'badge text-[10px] px-1.5 py-0',
                filter === tab.key ? 'bg-white/20 text-white' : 'bg-brand-light text-brand-logo'
              )}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="card p-6 text-center mb-5">
          <p className="text-red-500 text-sm mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={refetch}>Retry</Button>
        </div>
      )}

      {/* Queue */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<CheckCircle2 size={40} />}
            title={filter === 'all' ? 'All clear!' : `No ${filter === 'first' ? 'first' : 'second'} approvals pending`}
            description={
              filter === 'all'
                ? 'No requests are currently awaiting your approval. Great work staying on top of things!'
                : 'No requests in this category right now.'
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {secondApprovals.length > 0 && filter === 'all' && (
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={14} className="text-accent-orange" />
              <p className="text-xs font-semibold text-accent-dark">
                {secondApprovals.length} request{secondApprovals.length !== 1 ? 's' : ''} awaiting second approval — these have passed quotation stage
              </p>
            </div>
          )}
          {filtered.map(pr => (
            <ApprovalRow key={pr.id} pr={pr} onActionComplete={refetch} />
          ))}
        </div>
      )}
    </div>
  )
}
