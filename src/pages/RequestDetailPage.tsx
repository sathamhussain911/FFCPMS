import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, Edit, Clock,
  FileText, Hash, CheckCircle2,
  Download, Paperclip, ChevronDown, ChevronUp,
} from 'lucide-react'
import { usePurchaseRequest } from '@/hooks/usePurchaseRequests'
import { useAuthStore } from '@/hooks/useAuth'
import { WorkflowStepper } from '@/components/ui/WorkflowStepper'
import {
  StatusBadge, PriorityBadge, PageLoader, Button, Alert, EmptyState,
} from '@/components/ui'
import { ApprovalActionPanel } from '@/components/approvals/ApprovalActionPanel'
import { QuotationPanel } from '@/components/quotations/QuotationPanel'
import { OrderDeliveryPanel } from '@/components/orders/OrderDeliveryPanel'
import {
  formatAED, formatDate, formatDateTime,
} from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

// ─── Section wrapper ──────────────────────────────────────────────────────────
function Section({
  title, children, defaultOpen = true, icon,
}: { title: string; children: React.ReactNode; defaultOpen?: boolean; icon?: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="card overflow-hidden">
      <button
        className="card-header w-full text-left hover:bg-brand-bg/50 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-2">
          {icon && <span className="text-brand-logo">{icon}</span>}
          <h3 className="font-semibold text-brand-dark text-sm">{title}</h3>
        </div>
        {open ? <ChevronUp size={15} className="text-brand-muted" /> : <ChevronDown size={15} className="text-brand-muted" />}
      </button>
      {open && <div className="card-body">{children}</div>}
    </div>
  )
}

// ─── Key-value detail row ─────────────────────────────────────────────────────
function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 py-2.5 border-b border-brand-border/50 last:border-0">
      <span className="text-xs font-semibold text-brand-muted uppercase tracking-wide w-36 flex-shrink-0 pt-0.5">
        {label}
      </span>
      <div className="text-sm text-brand-dark flex-1">{children}</div>
    </div>
  )
}

// ─── Items table ──────────────────────────────────────────────────────────────
function ItemsTable({ pr }: { pr: PurchaseRequest }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Item Name</th>
            <th>Description</th>
            <th className="text-right">Qty</th>
            <th>Unit</th>
            <th className="text-right">Unit Price (AED)</th>
            <th className="text-right">Total (AED)</th>
          </tr>
        </thead>
        <tbody>
          {pr.items.map((item, i) => (
            <tr key={item.id}>
              <td className="text-brand-muted text-xs w-8">{i + 1}</td>
              <td className="font-semibold text-brand-dark">{item.name}</td>
              <td className="text-brand-muted text-xs">{item.description || '—'}</td>
              <td className="text-right">{item.quantity}</td>
              <td className="text-brand-muted text-xs">{item.unit}</td>
              <td className="text-right">{formatAED(item.estimated_unit_price)}</td>
              <td className="text-right font-bold text-brand-dark">{formatAED(item.total_estimated)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={6} className="text-right font-bold text-xs text-brand-muted uppercase tracking-wide pt-3 pb-1">
              Total Estimated Value
            </td>
            <td className="text-right font-display font-bold text-lg text-brand-dark pt-3 pb-1">
              {formatAED(pr.total_estimated)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

// ─── History timeline ─────────────────────────────────────────────────────────
function HistoryTimeline({ pr }: { pr: PurchaseRequest }) {
  if (pr.history.length === 0) {
    return <EmptyState icon={<Clock size={28} />} title="No history yet" />
  }
  return (
    <div className="space-y-0">
      {[...pr.history].reverse().map((entry, i) => (
        <div key={entry.id} className={cn('flex gap-4', i < pr.history.length - 1 && 'pb-5 relative')}>
          {/* Line */}
          {i < pr.history.length - 1 && (
            <div className="absolute left-[13px] top-7 bottom-0 w-0.5 bg-brand-border" />
          )}
          {/* Dot */}
          <div className="w-7 h-7 bg-brand-light border-2 border-brand-logo rounded-full flex items-center justify-center flex-shrink-0 z-10">
            <div className="w-2 h-2 bg-brand-logo rounded-full" />
          </div>
          {/* Content */}
          <div className="flex-1 pb-1">
            <p className="text-sm font-semibold text-brand-dark leading-snug">{entry.action}</p>
            <p className="text-xs text-brand-muted mt-0.5">
              by {entry.performed_by_name} · {formatDateTime(entry.date)}
            </p>
            {entry.note && (
              <p className="text-xs text-brand-muted mt-1.5 bg-brand-bg rounded-lg px-3 py-2 border border-brand-border">
                "{entry.note}"
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Main detail page ─────────────────────────────────────────────────────────
export function RequestDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { request: pr, isLoading, error, refetch } = usePurchaseRequest(id)

  if (isLoading) return <PageLoader message="Loading request..." />
  if (error || !pr) {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="Could not load request">
          {error ?? 'Request not found'}
        </Alert>
        <Button variant="outline" leftIcon={<ArrowLeft size={15} />} className="mt-4" onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    )
  }

  const isRequester      = user?.id === pr.requester_id
  const isManager        = user?.id === pr.manager_id
  const canEdit          = isRequester && pr.status === 'draft'

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* ── Page header ── */}
      <div className="flex items-start gap-4">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl border border-brand-border flex items-center justify-center text-brand-muted hover:bg-brand-light hover:text-brand-dark transition-colors flex-shrink-0 mt-0.5"
        >
          <ArrowLeft size={17} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5 mb-1">
            <span className="font-mono text-xs text-brand-muted bg-brand-bg border border-brand-border px-2 py-0.5 rounded-md">
              {pr.pr_number}
            </span>
            <StatusBadge status={pr.status} />
            <PriorityBadge priority={pr.priority} />
          </div>
          <h1 className="font-display text-2xl font-bold text-brand-dark leading-tight">{pr.title}</h1>
          <p className="text-sm text-brand-muted mt-1">
            {pr.department} · Raised by {pr.requester?.full_name ?? '—'} · {formatDate(pr.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {canEdit && (
            <Link to={`/requests/${pr.id}/edit`}>
              <Button variant="outline" size="sm" leftIcon={<Edit size={13} />}>Edit Draft</Button>
            </Link>
          )}
        </div>
      </div>

      {/* ── Workflow stepper ── */}
      <div className="card">
        <div className="card-body">
          <WorkflowStepper status={pr.status} />
        </div>
      </div>

      {/* ── Rejection notice ── */}
      {pr.status === 'rejected' && pr.rejection_reason && (
        <Alert type="danger" title="Request Rejected">
          <strong>Reason:</strong> {pr.rejection_reason}
          {pr.manager?.full_name && (
            <span className="block mt-1 text-xs opacity-80">Rejected by {pr.manager.full_name}</span>
          )}
        </Alert>
      )}

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left col — main content */}
        <div className="lg:col-span-2 space-y-5">

          {/* Request details */}
          <Section title="Request Details" icon={<FileText size={16} />}>
            <DetailRow label="Title">{pr.title}</DetailRow>
            <DetailRow label="Department">{pr.department}</DetailRow>
            <DetailRow label="Required By">
              <span className={cn(
                pr.required_by && new Date(pr.required_by) < new Date() && !['completed', 'rejected'].includes(pr.status)
                  ? 'text-red-500 font-semibold'
                  : ''
              )}>
                {formatDate(pr.required_by)}
              </span>
            </DetailRow>
            <DetailRow label="Priority">
              <PriorityBadge priority={pr.priority} />
            </DetailRow>
            <DetailRow label="Status">
              <StatusBadge status={pr.status} />
            </DetailRow>
            <DetailRow label="Justification">
              <p className="text-sm leading-relaxed">{pr.justification}</p>
            </DetailRow>
            {pr.notes && (
              <DetailRow label="Notes">
                <p className="text-sm leading-relaxed text-brand-muted">{pr.notes}</p>
              </DetailRow>
            )}
          </Section>

          {/* Items */}
          <Section title={`Items (${pr.items.length})`} icon={<Hash size={16} />}>
            {pr.items.length === 0 ? (
              <EmptyState icon={<FileText size={28} />} title="No items" />
            ) : (
              <ItemsTable pr={pr} />
            )}
          </Section>

          {/* M4 — Quotations panel */}
          {user && (
            <QuotationPanel
              pr={pr}
              viewerRole={user.role}
              viewerId={user.id}
              onActionComplete={refetch}
            />
          )}

          {/* Attachments */}
          <Section title={`Attachments (${pr.attachments.length})`} icon={<Paperclip size={16} />} defaultOpen={false}>
            {pr.attachments.length === 0 ? (
              <div className="text-center py-6">
                <Paperclip size={24} className="text-brand-muted/30 mx-auto mb-2" />
                <p className="text-sm text-brand-muted">No attachments uploaded yet</p>
                {(isRequester || user?.role === 'purchase_executive' || user?.role === 'purchase_department') && (
                  <p className="text-xs text-brand-muted mt-1">Attachment upload coming in a future update</p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {pr.attachments.map(att => (
                  <div key={att.id} className="flex items-center gap-3 p-3 bg-brand-bg rounded-lg border border-brand-border">
                    <FileText size={16} className="text-brand-logo flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-brand-dark truncate">{att.name}</p>
                      <p className="text-xs text-brand-muted">
                        {(att.size / 1024).toFixed(1)} KB · {formatDate(att.uploaded_at)}
                      </p>
                    </div>
                    <a href={att.url} target="_blank" rel="noreferrer">
                      <Button variant="outline" size="sm" leftIcon={<Download size={12} />}>Download</Button>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* Activity history */}
          <Section title="Activity History" icon={<Clock size={16} />} defaultOpen={false}>
            <HistoryTimeline pr={pr} />
          </Section>
        </div>

        {/* Right col — meta + actions */}
        <div className="space-y-5">
          {/* Meta card */}
          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-brand-dark text-sm">Request Info</h3>
            </div>
            <div className="card-body space-y-4">
              <div>
                <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-2">Requester</p>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-brand-logo rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-xs font-bold">
                      {pr.requester?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() ?? '?'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-brand-dark">{pr.requester?.full_name ?? '—'}</p>
                    <p className="text-xs text-brand-muted">{pr.requester?.department}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-2">Line Manager</p>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-700 text-xs font-bold">
                      {pr.manager?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() ?? '?'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-brand-dark">{pr.manager?.full_name ?? '—'}</p>
                    <p className="text-xs text-brand-muted">{pr.manager?.department}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                {[
                  ['Created',     formatDate(pr.created_at)],
                  ['Updated',     formatDate(pr.updated_at)],
                  ['Required By', formatDate(pr.required_by)],
                  ['Est. Value',  formatAED(pr.total_estimated)],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-brand-muted font-semibold">{label}</span>
                    <span className="text-brand-dark font-semibold">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* PO Info — if order placed */}
          {pr.po_number && (
            <div className="card border-brand-logo/30">
              <div className="card-header bg-brand-light/50">
                <h3 className="font-semibold text-brand-dark text-sm flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-brand-logo" />
                  Purchase Order
                </h3>
              </div>
              <div className="card-body space-y-2">
                {[
                  ['PO Number',    pr.po_number],
                  ['Order Date',   formatDate(pr.order_placed_at ?? '')],
                  ['Supplier Ref', pr.supplier_reference ?? '—'],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-brand-muted font-semibold">{label}</span>
                    <span className="text-brand-dark font-mono font-semibold">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Draft edit shortcut */}
          {pr.status === 'draft' && isRequester && (
            <div className="card border-amber-200">
              <div className="card-body">
                <Alert type="warning" title="Draft — Not Submitted">
                  This request is saved as a draft. Edit it and submit when ready.
                </Alert>
                <Link to={`/requests/${pr.id}/edit`} className="block mt-4">
                  <Button variant="outline" className="w-full justify-center" leftIcon={<Edit size={14} />}>
                    Edit Draft
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* M3 — Approval action panel */}
          {user && (
            <ApprovalActionPanel
              pr={pr}
              viewerRole={user.role}
              viewerId={user.id}
              onActionComplete={refetch}
            />
          )}

          {/* M5 — Order / Delivery / Acknowledgement panel */}
          {user && (
            <OrderDeliveryPanel
              pr={pr}
              viewerRole={user.role}
              viewerId={user.id}
              onActionComplete={refetch}
            />
          )}
        </div>
      </div>
    </div>
  )
}
