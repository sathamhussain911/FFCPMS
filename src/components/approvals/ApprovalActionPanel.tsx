import { useState } from 'react'
import {
  ThumbsUp, ThumbsDown, XCircle, CheckCircle2,
  AlertTriangle, MessageSquare, ChevronDown, ChevronUp,
  RotateCcw, Ban,
} from 'lucide-react'
import { useApprovalActions } from '@/hooks/useApprovals'
import { Button, Modal, Alert } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

// ─── Approve modal ────────────────────────────────────────────────────────────
function ApproveModal({
  isOpen, onClose, onConfirm, isLoading, isSecond,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: (comment: string) => void
  isLoading: boolean
  isSecond: boolean
}) {
  const [comment, setComment] = useState('')
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isSecond ? 'Grant Second Approval' : 'Approve Request'}
      subtitle={
        isSecond
          ? 'This will authorise the purchase order and notify the Purchase Department.'
          : 'This will forward the request to Purchase Executive for quotation sourcing.'
      }
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button
            variant="primary"
            leftIcon={<CheckCircle2 size={15} />}
            loading={isLoading}
            onClick={() => { onConfirm(comment); onClose() }}
          >
            {isSecond ? 'Confirm & Authorise PO' : 'Confirm Approval'}
          </Button>
        </>
      }
    >
      <Alert type="success" title={isSecond ? 'Ready to authorise' : 'Ready to approve'}>
        {isSecond
          ? 'A Purchase Order number will be automatically generated and the Purchase Department will be notified to proceed with ordering.'
          : 'The Purchase Executive team will be notified to source at least 3 quotations for this request.'}
      </Alert>
      <div className="mt-4">
        <label className="form-label">
          Comment <span className="text-brand-muted font-normal">(optional)</span>
        </label>
        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          rows={3}
          placeholder="Add any notes or instructions for the next stage..."
          className="form-input resize-none"
        />
      </div>
    </Modal>
  )
}

// ─── Reject modal ─────────────────────────────────────────────────────────────
function RejectModal({
  isOpen, onClose, onConfirm, isLoading, isSecond,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: (reason: string) => void
  isLoading: boolean
  isSecond: boolean
}) {
  const [reason, setReason] = useState('')
  const isValid = reason.trim().length >= 5

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isSecond ? 'Return for Re-evaluation' : 'Reject Request'}
      subtitle={
        isSecond
          ? 'The request will be sent back to the requester to re-select a quotation.'
          : 'The requester will be notified with your reason.'
      }
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button
            variant="danger"
            leftIcon={isSecond ? <RotateCcw size={15} /> : <XCircle size={15} />}
            loading={isLoading}
            disabled={!isValid}
            onClick={() => { onConfirm(reason); setReason(''); onClose() }}
          >
            {isSecond ? 'Return for Re-evaluation' : 'Confirm Rejection'}
          </Button>
        </>
      }
    >
      <Alert type={isSecond ? 'warning' : 'danger'} title={isSecond ? 'Quotation re-selection required' : 'Rejection is final'}>
        {isSecond
          ? 'The requester will be asked to review all quotations and make a new selection before this request can proceed.'
          : 'Once rejected, the requester will need to submit a new purchase request if the need still exists.'}
      </Alert>
      <div className="mt-4">
        <label className="form-label">
          Reason <span className="text-red-500">*</span>
        </label>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          rows={3}
          placeholder={
            isSecond
              ? 'Why is this quotation selection not acceptable?'
              : 'Clearly explain why this request is being rejected...'
          }
          className={cn('form-input resize-none', !isValid && reason.length > 0 && 'border-red-400')}
        />
        {!isValid && reason.length > 0 && (
          <p className="form-error">Please provide a clear reason (at least 5 characters)</p>
        )}
      </div>
    </Modal>
  )
}

// ─── Cancel modal (requester) ─────────────────────────────────────────────────
function CancelModal({
  isOpen, onClose, onConfirm, isLoading,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: (reason: string) => void
  isLoading: boolean
}) {
  const [reason, setReason] = useState('')
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cancel Request"
      subtitle="This request will be marked as cancelled."
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Keep Request</Button>
          <Button
            variant="danger"
            leftIcon={<Ban size={15} />}
            loading={isLoading}
            disabled={reason.trim().length < 3}
            onClick={() => { onConfirm(reason); onClose() }}
          >
            Cancel Request
          </Button>
        </>
      }
    >
      <div>
        <label className="form-label">Reason for cancellation <span className="text-red-500">*</span></label>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          rows={2}
          placeholder="e.g. No longer required, budget cut..."
          className="form-input resize-none"
        />
      </div>
    </Modal>
  )
}

// ─── Main action panel ────────────────────────────────────────────────────────
interface ApprovalActionPanelProps {
  pr: PurchaseRequest
  viewerRole: string
  viewerId: string
  onActionComplete: () => void
}

export function ApprovalActionPanel({
  pr, viewerRole, viewerId, onActionComplete,
}: ApprovalActionPanelProps) {
  const [showApprove, setShowApprove] = useState(false)
  const [showReject,  setShowReject]  = useState(false)
  const [showCancel,  setShowCancel]  = useState(false)

  const {
    isLoading, doApproveFirst, doRejectFirst,
    doApproveSecond, doRejectSecond, doCancel,
  } = useApprovalActions(pr.id, onActionComplete)

  const isManager   = viewerId === pr.manager_id
  const isRequester = viewerId === pr.requester_id
  const isSecond    = pr.status === 'pending_manager_2'

  // ── Manager first approval ────────────────────────────────
  if (isManager && pr.status === 'pending_manager_1') {
    return (
      <>
        <div className="card border-accent-orange/50">
          <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center gap-2.5">
            <div className="w-2 h-2 bg-accent-orange rounded-full animate-pulse" />
            <h3 className="font-bold text-sm text-amber-900">Action Required — First Approval</h3>
          </div>
          <div className="p-5 space-y-3">
            <p className="text-xs text-brand-muted leading-relaxed">
              Review this purchase request and either approve it to proceed to quotation sourcing, or reject it with a clear reason.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="danger"
                leftIcon={<ThumbsDown size={14} />}
                className="justify-center"
                disabled={isLoading}
                onClick={() => setShowReject(true)}
              >
                Reject
              </Button>
              <Button
                variant="primary"
                leftIcon={<ThumbsUp size={14} />}
                className="justify-center"
                disabled={isLoading}
                onClick={() => setShowApprove(true)}
              >
                Approve
              </Button>
            </div>
          </div>
        </div>

        <ApproveModal
          isOpen={showApprove}
          onClose={() => setShowApprove(false)}
          onConfirm={doApproveFirst}
          isLoading={isLoading}
          isSecond={false}
        />
        <RejectModal
          isOpen={showReject}
          onClose={() => setShowReject(false)}
          onConfirm={doRejectFirst}
          isLoading={isLoading}
          isSecond={false}
        />
      </>
    )
  }

  // ── Manager second approval ───────────────────────────────
  if (isManager && pr.status === 'pending_manager_2') {
    const selectedQ = pr.quotations.find(q => q.id === pr.selected_quotation_id)
    return (
      <>
        <div className="card border-accent-orange/50">
          <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center gap-2.5">
            <div className="w-2 h-2 bg-accent-orange rounded-full animate-pulse" />
            <h3 className="font-bold text-sm text-amber-900">Action Required — Second Approval</h3>
          </div>
          <div className="p-5 space-y-3">
            {selectedQ && (
              <div className="bg-brand-light border border-brand-border rounded-lg p-3 text-xs space-y-1">
                <p className="font-bold text-brand-dark text-xs uppercase tracking-wide mb-2">Selected Quotation</p>
                <div className="flex justify-between">
                  <span className="text-brand-muted">Vendor</span>
                  <span className="font-semibold text-brand-dark">{selectedQ.vendor_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-muted">Total Amount</span>
                  <span className="font-bold text-brand-dark">AED {selectedQ.total_amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-muted">Lead Time</span>
                  <span className="font-semibold">{selectedQ.delivery_lead_time}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-brand-muted">Payment</span>
                  <span className="font-semibold">{selectedQ.payment_terms}</span>
                </div>
              </div>
            )}
            {pr.selection_reason && (
              <p className="text-xs text-brand-muted italic border-l-2 border-brand-border pl-3">
                Requester's reason: "{pr.selection_reason}"
              </p>
            )}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Button
                variant="outline"
                leftIcon={<RotateCcw size={14} />}
                className="justify-center"
                disabled={isLoading}
                onClick={() => setShowReject(true)}
              >
                Return
              </Button>
              <Button
                variant="primary"
                leftIcon={<CheckCircle2 size={14} />}
                className="justify-center"
                disabled={isLoading}
                onClick={() => setShowApprove(true)}
              >
                Authorise PO
              </Button>
            </div>
          </div>
        </div>

        <ApproveModal
          isOpen={showApprove}
          onClose={() => setShowApprove(false)}
          onConfirm={doApproveSecond}
          isLoading={isLoading}
          isSecond={true}
        />
        <RejectModal
          isOpen={showReject}
          onClose={() => setShowReject(false)}
          onConfirm={doRejectSecond}
          isLoading={isLoading}
          isSecond={true}
        />
      </>
    )
  }

  // ── Requester: pending first approval ─────────────────────
  if (isRequester && pr.status === 'pending_manager_1') {
    return (
      <>
        <div className="card">
          <div className="card-body space-y-3">
            <Alert type="info" title="Awaiting Manager Approval">
              Submitted and awaiting approval from {pr.manager?.full_name ?? 'your manager'}.
            </Alert>
            <Button
              variant="outline"
              leftIcon={<Ban size={14} />}
              className="w-full justify-center text-red-500 border-red-200 hover:bg-red-50"
              onClick={() => setShowCancel(true)}
              disabled={isLoading}
            >
              Cancel Request
            </Button>
          </div>
        </div>
        <CancelModal
          isOpen={showCancel}
          onClose={() => setShowCancel(false)}
          onConfirm={doCancel}
          isLoading={isLoading}
        />
      </>
    )
  }

  // ── Requester: rejected ───────────────────────────────────
  if (isRequester && pr.status === 'rejected') {
    return (
      <div className="card border-red-200">
        <div className="card-body">
          <Alert type="danger" title="Request Rejected">
            {pr.rejection_reason ?? 'No reason provided.'}
          </Alert>
          <p className="text-xs text-brand-muted mt-3">
            If this purchase is still required, please submit a new request with the feedback addressed.
          </p>
        </div>
      </div>
    )
  }

  // ── Completed ─────────────────────────────────────────────
  if (pr.status === 'completed') {
    return (
      <div className="card border-green-200 bg-green-50/30">
        <div className="card-body">
          <div className="flex items-center gap-2.5 text-green-700">
            <CheckCircle2 size={20} />
            <p className="font-bold text-sm">Request Completed</p>
          </div>
          {pr.ack_date && (
            <p className="text-xs text-brand-muted mt-2">
              Acknowledged on {pr.ack_date}
            </p>
          )}
        </div>
      </div>
    )
  }

  return null
}
