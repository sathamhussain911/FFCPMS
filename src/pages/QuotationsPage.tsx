import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Package, Eye, ChevronRight, CheckCircle2, Clock,
  AlertTriangle, Star, Plus, TrendingDown, ArrowRight,
} from 'lucide-react'
import { useQuotationQueue } from '@/hooks/useQuotations'
import { useAuthStore } from '@/hooks/useAuth'
import {
  PriorityBadge, Button, PageLoader, EmptyState, Alert,
} from '@/components/ui'
import { formatAED, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

// ─── Queue row card ───────────────────────────────────────────────────────────
function QueueCard({ pr }: { pr: PurchaseRequest }) {
  const quotCount = pr.quotations.length
  const hasMin = quotCount >= 3
  const isFull = quotCount >= 5

  const progressPct = Math.min((quotCount / 3) * 100, 100)

  return (
    <Link to={`/requests/${pr.id}`} className="block">
      <div className={cn(
        'card hover:shadow-md transition-all duration-200 hover:-translate-y-0.5',
        !hasMin && 'border-accent-orange/40',
      )}>
        <div className="card-body">
          <div className="flex items-start gap-4">
            {/* Priority bar */}
            <div className={cn(
              'w-1 self-stretch rounded-full flex-shrink-0 mt-1',
              pr.priority === 'urgent' ? 'bg-red-400' :
              pr.priority === 'high'   ? 'bg-orange-400' :
              pr.priority === 'medium' ? 'bg-blue-400' : 'bg-gray-300',
            )} />

            <div className="flex-1 min-w-0">
              {/* Top row */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-mono text-xs text-brand-muted">{pr.pr_number}</span>
                    <PriorityBadge priority={pr.priority} />
                  </div>
                  <p className="font-bold text-brand-dark text-base leading-snug">{pr.title}</p>
                  <p className="text-xs text-brand-muted mt-0.5">
                    {pr.department} · Requested by {pr.requester?.full_name ?? '—'} · {formatDate(pr.created_at)}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-brand-muted">Est. Value</p>
                  <p className="font-bold text-brand-dark">{formatAED(pr.total_estimated)}</p>
                </div>
              </div>

              {/* Items preview */}
              {pr.items.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {pr.items.slice(0, 3).map(item => (
                    <span key={item.id} className="badge bg-brand-bg text-brand-muted border border-brand-border text-[11px]">
                      {item.quantity} {item.unit} {item.name}
                    </span>
                  ))}
                  {pr.items.length > 3 && (
                    <span className="badge bg-brand-bg text-brand-muted border border-brand-border text-[11px]">
                      +{pr.items.length - 3} more
                    </span>
                  )}
                </div>
              )}

              {/* Justification preview */}
              <p className="text-xs text-brand-muted line-clamp-2 mb-3">{pr.justification}</p>

              {/* Required by */}
              <div className="flex items-center gap-1.5 text-xs mb-4">
                <Clock size={12} className="text-brand-muted" />
                <span className="text-brand-muted">Required by:</span>
                <span className={cn(
                  'font-semibold',
                  pr.required_by && new Date(pr.required_by) < new Date() ? 'text-red-500' : 'text-brand-dark'
                )}>
                  {formatDate(pr.required_by)}
                </span>
              </div>

              {/* Quotation progress */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-brand-dark">
                    Quotations: {quotCount} / 3 minimum
                  </span>
                  {hasMin && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-brand-green">
                      <CheckCircle2 size={12} />
                      Ready to submit
                    </span>
                  )}
                  {!hasMin && quotCount > 0 && (
                    <span className="text-xs text-accent-orange font-semibold">
                      {3 - quotCount} more needed
                    </span>
                  )}
                  {quotCount === 0 && (
                    <span className="text-xs text-red-500 font-semibold flex items-center gap-1">
                      <AlertTriangle size={12} /> None added yet
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div className="h-2 bg-brand-border rounded-full overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      hasMin ? 'bg-brand-logo' : 'bg-accent-orange',
                    )}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {/* Quotation vendor pills */}
                {quotCount > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {pr.quotations.map(q => (
                      <span key={q.id} className={cn(
                        'flex items-center gap-1 badge text-[11px]',
                        q.is_recommended
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-brand-light text-brand-green border border-brand-border'
                      )}>
                        {q.is_recommended && <Star size={9} fill="currentColor" />}
                        {q.vendor_name} — {formatAED(q.total_amount)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <ArrowRight size={16} className="text-brand-muted flex-shrink-0 mt-1" />
          </div>
        </div>
      </div>
    </Link>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────
export function QuotationsPage() {
  const { user } = useAuthStore()
  const { queue, isLoading, error, refetch } = useQuotationQueue()

  if (user?.role !== 'purchase_executive' && user?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="Access Denied">
          This page is only accessible to the Purchase Executive team.
        </Alert>
      </div>
    )
  }

  if (isLoading) return <PageLoader message="Loading quotation queue..." />

  const noQuotations   = queue.filter(p => p.quotations.length === 0)
  const inProgress     = queue.filter(p => p.quotations.length > 0 && p.quotations.length < 3)
  const readyToSubmit  = queue.filter(p => p.quotations.length >= 3)

  const urgentCount = queue.filter(p =>
    p.priority === 'urgent' ||
    (p.required_by && new Date(p.required_by) < new Date(Date.now() + 3 * 86400000))
  ).length

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Quotations Queue</h1>
        <p className="page-subtitle">
          {queue.length} request{queue.length !== 1 ? 's' : ''} awaiting quotation sourcing
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total in Queue', value: queue.length,          color: '#2563eb', bg: '#dbeafe',   icon: <Package size={18} /> },
          { label: 'Not Started',    value: noQuotations.length,   color: '#991b1b', bg: '#fee2e2',   icon: <AlertTriangle size={18} /> },
          { label: 'In Progress',    value: inProgress.length,     color: '#F5A02A', bg: '#fff7ed',   icon: <Clock size={18} /> },
          { label: 'Ready to Submit',value: readyToSubmit.length,  color: '#5BA829', bg: '#EDF7E0',   icon: <CheckCircle2 size={18} /> },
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

      {/* Urgent alert */}
      {urgentCount > 0 && (
        <Alert type="warning" title={`${urgentCount} urgent / near-deadline request${urgentCount !== 1 ? 's' : ''}`}>
          Some requests are marked urgent or have a required-by date within 3 days. Please prioritise these.
        </Alert>
      )}

      {/* Error */}
      {error && (
        <div className="card p-6 text-center mb-5 mt-4">
          <p className="text-red-500 text-sm mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={refetch}>Retry</Button>
        </div>
      )}

      {/* Queue */}
      {queue.length === 0 ? (
        <div className="card mt-4">
          <EmptyState
            icon={<CheckCircle2 size={40} />}
            title="Queue is clear!"
            description="No purchase requests are currently awaiting quotation sourcing."
          />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Sort: urgent/high priority first, then by date */}
          {[...queue]
            .sort((a, b) => {
              const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
              const byPriority = priorityOrder[b.priority] - priorityOrder[a.priority]
              if (byPriority !== 0) return byPriority
              return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            })
            .map(pr => <QueueCard key={pr.id} pr={pr} />)
          }
        </div>
      )}
    </div>
  )
}
