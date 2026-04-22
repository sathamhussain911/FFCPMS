import { useState } from 'react'
import {
  Plus, Send, LayoutGrid, Table, Info,
  CheckCircle2, AlertTriangle, Star, Check,
} from 'lucide-react'
import { useQuotationActions, useQuotationSelection } from '@/hooks/useQuotations'
import { AddQuotationModal } from './AddQuotationModal'
import { QuotationComparisonTable } from './QuotationComparisonTable'
import { Button, Alert } from '@/components/ui'
import { formatAED } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

interface QuotationPanelProps {
  pr: PurchaseRequest
  viewerRole: string
  viewerId: string
  onActionComplete: () => void
}

export function QuotationPanel({
  pr, viewerRole, viewerId, onActionComplete,
}: QuotationPanelProps) {
  const [showAddModal, setShowAddModal] = useState(false)
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')
  const [selectedId, setSelectedId] = useState<string | null>(
    pr.selected_quotation_id ?? null
  )
  const [selectionReason, setSelectionReason] = useState(pr.selection_reason ?? '')

  const isPurchaseExec = viewerRole === 'purchase_executive'
  const isRequester    = viewerId === pr.requester_id
  const isViewOnly     = !isPurchaseExec && !isRequester

  // Total quantity across all items for auto-calc hint
  const totalQty = pr.items.reduce((sum, i) => sum + i.quantity, 0)

  const actions = useQuotationActions(pr.id, pr.quotations.length, onActionComplete)
  const selectionHook = useQuotationSelection(pr.id, onActionComplete)

  // Status-based rendering
  const showQuotationSection =
    pr.status === 'quotation_sourcing' ||
    pr.status === 'requester_review' ||
    pr.status === 'pending_manager_2' ||
    pr.status === 'order_placed' ||
    pr.status === 'pending_ack' ||
    pr.status === 'completed' ||
    pr.status === 'delivery_issue'

  if (!showQuotationSection) return null

  const quotCount = pr.quotations.length
  const selectedQuotation = pr.quotations.find(q => q.id === (pr.selected_quotation_id ?? selectedId))

  return (
    <>
      <div className="card overflow-hidden">
        {/* Header */}
        <div className="card-header">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-brand-dark text-sm">
              Quotations
            </h3>
            {/* Count pill with progress */}
            <div className="flex items-center gap-1.5">
              <div className={cn(
                'flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold',
                quotCount >= 3 ? 'bg-brand-light text-brand-green' : 'bg-amber-100 text-amber-800'
              )}>
                {quotCount}/{actions.maxQuotations}
                {quotCount >= 3 ? (
                  <Check size={11} strokeWidth={3} />
                ) : (
                  <span className="opacity-70">min 3</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View toggle */}
            {quotCount > 0 && (
              <div className="flex items-center border border-brand-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('cards')}
                  className={cn(
                    'p-1.5 transition-colors',
                    viewMode === 'cards' ? 'bg-brand-logo text-white' : 'text-brand-muted hover:bg-brand-light'
                  )}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={cn(
                    'p-1.5 transition-colors',
                    viewMode === 'table' ? 'bg-brand-logo text-white' : 'text-brand-muted hover:bg-brand-light'
                  )}
                >
                  <Table size={14} />
                </button>
              </div>
            )}

            {/* Add button — Purchase Executive only in sourcing stage */}
            {isPurchaseExec && pr.status === 'quotation_sourcing' && actions.canAddMore && (
              <Button
                size="sm"
                leftIcon={<Plus size={13} />}
                onClick={() => setShowAddModal(true)}
                disabled={actions.isLoading}
              >
                Add Quotation
              </Button>
            )}
          </div>
        </div>

        <div className="card-body space-y-4">
          {/* Purchase Exec instructions */}
          {isPurchaseExec && pr.status === 'quotation_sourcing' && quotCount === 0 && (
            <Alert type="info" title="Quotation Sourcing Required">
              Add at least 3 and up to 5 vendor quotations for this request. Mark the best option as recommended to guide the requester.
            </Alert>
          )}

          {isPurchaseExec && pr.status === 'quotation_sourcing' && quotCount > 0 && quotCount < 3 && (
            <Alert type="warning">
              {3 - quotCount} more quotation{3 - quotCount !== 1 ? 's' : ''} required before you can send for review.
            </Alert>
          )}

          {/* Requester review instructions */}
          {isRequester && pr.status === 'requester_review' && !pr.selected_quotation_id && (
            <Alert type="info" title="Please Review & Select">
              Compare the quotations below and select the vendor you believe offers the best value. Your selection will be sent to your manager for final approval.
            </Alert>
          )}

          {/* Re-selection notice (returned by manager) */}
          {isRequester && pr.status === 'requester_review' && pr.selected_quotation_id === null && pr.history.some(h => h.action.includes('Re-evaluation')) && (
            <Alert type="warning" title="Re-selection Required">
              Your manager has asked you to reconsider the vendor selection. Please review all quotations and make a new selection.
            </Alert>
          )}

          {/* Quotation cards or table */}
          <QuotationComparisonTable
            quotations={pr.quotations}
            selectedQuotationId={pr.selected_quotation_id ?? selectedId}
            viewMode={viewMode}
            canDelete={isPurchaseExec && pr.status === 'quotation_sourcing'}
            canSetRecommended={isPurchaseExec && pr.status === 'quotation_sourcing'}
            onDelete={actions.doDeleteQuotation}
            onSetRecommended={actions.doSetRecommended}
            canSelect={isRequester && pr.status === 'requester_review'}
            onSelect={setSelectedId}
          />

          {/* Purchase Exec — submit for review */}
          {isPurchaseExec && pr.status === 'quotation_sourcing' && quotCount >= 3 && (
            <div className="pt-3 border-t border-brand-border">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-brand-dark">
                    {quotCount} quotation{quotCount !== 1 ? 's' : ''} ready
                  </p>
                  <p className="text-xs text-brand-muted">
                    Sending will notify the requester to review and select
                  </p>
                </div>
                <Button
                  leftIcon={<Send size={14} />}
                  loading={actions.isLoading}
                  onClick={actions.doSubmitForReview}
                >
                  Send to Requester
                </Button>
              </div>
            </div>
          )}

          {/* Requester — selection reason + confirm */}
          {isRequester && pr.status === 'requester_review' && (
            <div className="pt-3 border-t border-brand-border space-y-3">
              <div className="form-group mb-0">
                <label className="form-label">
                  Reason for Selection <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={selectionReason}
                  onChange={e => setSelectionReason(e.target.value)}
                  rows={2}
                  placeholder="Why did you choose this vendor? Consider price, lead time, reliability, payment terms..."
                  className="form-input resize-none"
                  disabled={!selectedId}
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  {selectedId ? (
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircle2 size={15} className="text-brand-logo" />
                      <span className="text-brand-dark font-semibold">
                        {pr.quotations.find(q => q.id === selectedId)?.vendor_name ?? '—'} selected
                      </span>
                      <span className="text-brand-muted">
                        — {formatAED(pr.quotations.find(q => q.id === selectedId)?.total_amount ?? 0)}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm text-brand-muted">No vendor selected yet</p>
                  )}
                </div>
                <Button
                  leftIcon={<Send size={14} />}
                  disabled={!selectedId || !selectionReason.trim() || selectionHook.isLoading}
                  loading={selectionHook.isLoading}
                  onClick={() => selectedId && selectionHook.doSelect(selectedId, selectionReason)}
                >
                  Confirm & Submit for Approval
                </Button>
              </div>
            </div>
          )}

          {/* Read-only: show which was selected and why */}
          {selectedQuotation && pr.status !== 'requester_review' && (
            <div className="pt-3 border-t border-brand-border">
              <p className="text-xs font-bold text-brand-muted uppercase tracking-wide mb-2">Selected Vendor</p>
              <div className="flex items-center gap-3 bg-brand-light rounded-lg px-4 py-3">
                <CheckCircle2 size={18} className="text-brand-logo flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-brand-dark text-sm">{selectedQuotation.vendor_name}</p>
                  <p className="text-xs text-brand-muted">
                    {formatAED(selectedQuotation.total_amount)} · {selectedQuotation.delivery_lead_time} · {selectedQuotation.payment_terms}
                  </p>
                  {pr.selection_reason && (
                    <p className="text-xs text-brand-muted mt-1 italic">"{pr.selection_reason}"</p>
                  )}
                </div>
                {selectedQuotation.is_recommended && (
                  <Star size={16} className="text-accent-orange flex-shrink-0" fill="currentColor" />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Quotation Modal */}
      {showAddModal && (
        <AddQuotationModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSubmit={actions.doAddQuotation}
          isLoading={actions.isLoading}
          quotationNumber={quotCount + 1}
          prTotalQty={totalQty}
        />
      )}
    </>
  )
}
