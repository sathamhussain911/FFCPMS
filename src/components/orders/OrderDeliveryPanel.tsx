import { useState } from 'react'
import {
  ShoppingCart, Truck, CheckCircle2, AlertCircle,
  Package, Clock, ClipboardCheck, RotateCcw,
  FileText, CalendarCheck,
} from 'lucide-react'
import { useOrderActions } from '@/hooks/useOrders'
import { Button, Alert, Modal } from '@/components/ui'
import { formatDate, formatAED } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'
import type { DeliveryStatusType } from '@/lib/ordersApi'

// ─── Confirm Order Modal ──────────────────────────────────────────────────────
function ConfirmOrderModal({
  isOpen, onClose, onConfirm, isLoading, pr,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: (ref: string, notes: string) => void
  isLoading: boolean
  pr: PurchaseRequest
}) {
  const [supplierRef, setSupplierRef] = useState('')
  const [notes, setNotes] = useState('')
  const selectedQ = pr.quotations.find(q => q.id === pr.selected_quotation_id)

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Confirm Order Placed"
      subtitle="Record that the physical order has been placed with the supplier"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button
            leftIcon={<ShoppingCart size={14} />}
            loading={isLoading}
            onClick={() => { onConfirm(supplierRef, notes); onClose() }}
          >
            Confirm Order Placed
          </Button>
        </>
      }
    >
      {selectedQ && (
        <div className="bg-brand-light rounded-xl p-4 mb-4 space-y-2">
          <p className="text-xs font-bold text-brand-muted uppercase tracking-wide">Order Details</p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              ['PO Number',   pr.po_number ?? '—'],
              ['Vendor',      selectedQ.vendor_name],
              ['Amount',      formatAED(selectedQ.total_amount)],
              ['Lead Time',   selectedQ.delivery_lead_time],
              ['Payment',     selectedQ.payment_terms],
              ['Contact',     selectedQ.vendor_contact],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-brand-muted font-semibold">{k}</p>
                <p className="text-brand-dark font-bold">{v}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="space-y-4">
        <div className="form-group mb-0">
          <label className="form-label">Supplier Order Reference</label>
          <input
            value={supplierRef}
            onChange={e => setSupplierRef(e.target.value)}
            placeholder="e.g. SUP-2026-0412, Invoice #1234..."
            className="form-input"
          />
          <p className="text-xs text-brand-muted mt-1">
            The reference number provided by the supplier for this order
          </p>
        </div>
        <div className="form-group mb-0">
          <label className="form-label">Notes</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={2}
            placeholder="Any additional notes about this order..."
            className="form-input resize-none"
          />
        </div>
      </div>
    </Modal>
  )
}

// ─── Mark Delivery Modal ──────────────────────────────────────────────────────
function MarkDeliveryModal({
  isOpen, onClose, onConfirm, isLoading, pr,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: (
    status: DeliveryStatusType,
    noteRef: string,
    date: string,
    discrepancy: string,
    partialDetails: string,
    newEta: string
  ) => void
  isLoading: boolean
  pr: PurchaseRequest
}) {
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatusType>('full')
  const [noteRef,        setNoteRef]        = useState('')
  const [deliveryDate,   setDeliveryDate]   = useState(new Date().toISOString().split('T')[0])
  const [discrepancy,    setDiscrepancy]    = useState('')
  const [partialDetails, setPartialDetails] = useState('')
  const [newEta,         setNewEta]         = useState('')

  const options: { value: DeliveryStatusType; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      value: 'full',
      label: 'Full Delivery Received',
      desc:  'All items have been received in full',
      icon:  <CheckCircle2 size={16} className="text-brand-logo" />,
    },
    {
      value: 'partial',
      label: 'Partial Delivery',
      desc:  'Some items received, remainder pending',
      icon:  <Package size={16} className="text-accent-orange" />,
    },
    {
      value: 'delayed',
      label: 'Delivery Delayed',
      desc:  'Supplier has delayed delivery',
      icon:  <Clock size={16} className="text-red-500" />,
    },
  ]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record Delivery Update"
      subtitle={`PO: ${pr.po_number} · ${pr.quotations.find(q => q.id === pr.selected_quotation_id)?.vendor_name ?? '—'}`}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button
            leftIcon={<Truck size={14} />}
            loading={isLoading}
            onClick={() => {
              onConfirm(deliveryStatus, noteRef, deliveryDate, discrepancy, partialDetails, newEta)
              onClose()
            }}
          >
            Submit Delivery Update
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Delivery status selection */}
        <div>
          <label className="form-label">Delivery Status <span className="text-red-500">*</span></label>
          <div className="space-y-2">
            {options.map(opt => (
              <label
                key={opt.value}
                className={cn(
                  'flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
                  deliveryStatus === opt.value
                    ? 'border-brand-logo bg-brand-light'
                    : 'border-brand-border hover:border-brand-logo/40'
                )}
              >
                <input
                  type="radio"
                  name="deliveryStatus"
                  value={opt.value}
                  checked={deliveryStatus === opt.value}
                  onChange={() => setDeliveryStatus(opt.value)}
                  className="mt-0.5"
                />
                <div className="flex items-center gap-2">
                  {opt.icon}
                  <div>
                    <p className="text-sm font-bold text-brand-dark">{opt.label}</p>
                    <p className="text-xs text-brand-muted">{opt.desc}</p>
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Delivery date — not for delayed */}
        {deliveryStatus !== 'delayed' && (
          <div className="form-group mb-0">
            <label className="form-label">Delivery Date</label>
            <input
              type="date"
              value={deliveryDate}
              onChange={e => setDeliveryDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]}
              className="form-input"
            />
          </div>
        )}

        {/* Delivery note reference */}
        {deliveryStatus !== 'delayed' && (
          <div className="form-group mb-0">
            <label className="form-label">Delivery Note Reference</label>
            <input
              value={noteRef}
              onChange={e => setNoteRef(e.target.value)}
              placeholder="e.g. DN-2026-0089"
              className="form-input"
            />
          </div>
        )}

        {/* Partial delivery details */}
        {deliveryStatus === 'partial' && (
          <div className="form-group mb-0">
            <label className="form-label">Partial Delivery Details</label>
            <textarea
              value={partialDetails}
              onChange={e => setPartialDetails(e.target.value)}
              rows={2}
              placeholder="What was received and what is still pending?"
              className="form-input resize-none"
            />
          </div>
        )}

        {/* New ETA for delayed */}
        {deliveryStatus === 'delayed' && (
          <div className="form-group mb-0">
            <label className="form-label">New Expected Delivery Date</label>
            <input
              type="date"
              value={newEta}
              onChange={e => setNewEta(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="form-input"
            />
          </div>
        )}

        {/* Discrepancy notes */}
        <div className="form-group mb-0">
          <label className="form-label">
            {deliveryStatus === 'delayed' ? 'Reason for Delay' : 'Discrepancies / Notes'}
          </label>
          <textarea
            value={discrepancy}
            onChange={e => setDiscrepancy(e.target.value)}
            rows={2}
            placeholder={
              deliveryStatus === 'delayed'
                ? 'Reason provided by supplier...'
                : 'Any damaged items, quantity differences, missing items...'
            }
            className="form-input resize-none"
          />
        </div>
      </div>
    </Modal>
  )
}

// ─── Acknowledgement Modal ────────────────────────────────────────────────────
function AcknowledgeModal({
  isOpen, onClose, onConfirm, isLoading, pr,
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: (status: 'ok' | 'issue', note: string) => void
  isLoading: boolean
  pr: PurchaseRequest
}) {
  const [ackStatus, setAckStatus] = useState<'ok' | 'issue'>('ok')
  const [note, setNote] = useState('')

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Acknowledge Receipt"
      subtitle={`Confirm receipt of items for ${pr.pr_number}`}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button
            variant={ackStatus === 'ok' ? 'primary' : 'danger'}
            leftIcon={ackStatus === 'ok' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            loading={isLoading}
            disabled={ackStatus === 'issue' && !note.trim()}
            onClick={() => { onConfirm(ackStatus, note); onClose() }}
          >
            {ackStatus === 'ok' ? 'Confirm & Complete' : 'Report Issue'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Delivery info summary */}
        <div className="bg-brand-light rounded-xl p-4 space-y-1.5">
          {[
            ['Delivery Date',   formatDate(pr.delivery_date ?? '')],
            ['Delivery Note',   pr.delivery_note_ref ?? 'N/A'],
            ['Delivery Status', pr.delivery_status === 'full' ? 'Full Delivery' : 'Partial Delivery'],
            ...(pr.delivery_discrepancy ? [['Discrepancy Notes', pr.delivery_discrepancy]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between text-xs">
              <span className="text-brand-muted font-semibold">{k}</span>
              <span className="text-brand-dark font-semibold">{v}</span>
            </div>
          ))}
        </div>

        {/* Status choice */}
        <div className="space-y-2">
          {[
            {
              value: 'ok' as const,
              label: 'Items received in good condition',
              desc: 'All received items match the order and are in acceptable condition',
              icon: <CheckCircle2 size={16} className="text-brand-logo" />,
            },
            {
              value: 'issue' as const,
              label: 'Issue / discrepancy found',
              desc: 'Items are damaged, incorrect, or not matching the order',
              icon: <AlertCircle size={16} className="text-red-500" />,
            },
          ].map(opt => (
            <label
              key={opt.value}
              className={cn(
                'flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all',
                ackStatus === opt.value
                  ? opt.value === 'ok' ? 'border-brand-logo bg-brand-light' : 'border-red-400 bg-red-50'
                  : 'border-brand-border hover:border-brand-logo/40'
              )}
            >
              <input
                type="radio"
                name="ackStatus"
                checked={ackStatus === opt.value}
                onChange={() => setAckStatus(opt.value)}
                className="mt-0.5"
              />
              <div className="flex items-start gap-2">
                {opt.icon}
                <div>
                  <p className="text-sm font-bold text-brand-dark">{opt.label}</p>
                  <p className="text-xs text-brand-muted">{opt.desc}</p>
                </div>
              </div>
            </label>
          ))}
        </div>

        {/* Issue description */}
        {ackStatus === 'issue' && (
          <div className="form-group mb-0">
            <label className="form-label">Describe the Issue <span className="text-red-500">*</span></label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={3}
              placeholder="Describe the issue in detail — damaged items, wrong quantities, incorrect products..."
              className="form-input resize-none"
            />
          </div>
        )}

        {ackStatus === 'ok' && (
          <div className="form-group mb-0">
            <label className="form-label">Optional Comment</label>
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={2}
              placeholder="Any notes about the delivery..."
              className="form-input resize-none"
            />
          </div>
        )}
      </div>
    </Modal>
  )
}

// ─── Main panel component ─────────────────────────────────────────────────────
interface OrderDeliveryPanelProps {
  pr: PurchaseRequest
  viewerRole: string
  viewerId: string
  onActionComplete: () => void
}

export function OrderDeliveryPanel({
  pr, viewerRole, viewerId, onActionComplete,
}: OrderDeliveryPanelProps) {
  const [showConfirmOrder,  setShowConfirmOrder]  = useState(false)
  const [showMarkDelivery,  setShowMarkDelivery]  = useState(false)
  const [showAcknowledge,   setShowAcknowledge]   = useState(false)

  const { isLoading, doConfirmOrder, doMarkDelivery, doAcknowledge } =
    useOrderActions(pr.id, onActionComplete)

  const isPurchaseDept = viewerRole === 'purchase_department'
  const isRequester    = viewerId === pr.requester_id

  // ── Order placed — Purchase Dept: confirm with supplier ────────────────────
  if (isPurchaseDept && pr.status === 'order_placed' && !pr.supplier_reference && !pr.order_placed_at) {
    return (
      <>
        <div className="card border-brand-logo/40">
          <div className="px-5 py-4 bg-brand-light border-b border-brand-border flex items-center gap-2.5">
            <div className="w-2 h-2 bg-brand-logo rounded-full animate-pulse" />
            <h3 className="font-bold text-sm text-brand-dark">Action Required — Place Order</h3>
          </div>
          <div className="p-5 space-y-4">
            {/* PO summary */}
            <div className="space-y-1.5">
              {[
                ['PO Number',  pr.po_number ?? '—'],
                ['Vendor',     pr.quotations.find(q => q.id === pr.selected_quotation_id)?.vendor_name ?? '—'],
                ['Amount',     formatAED(pr.quotations.find(q => q.id === pr.selected_quotation_id)?.total_amount ?? 0)],
                ['Lead Time',  pr.quotations.find(q => q.id === pr.selected_quotation_id)?.delivery_lead_time ?? '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs">
                  <span className="text-brand-muted font-semibold">{k}</span>
                  <span className="text-brand-dark font-bold">{v}</span>
                </div>
              ))}
            </div>
            <Button
              className="w-full justify-center"
              leftIcon={<ShoppingCart size={14} />}
              onClick={() => setShowConfirmOrder(true)}
              disabled={isLoading}
            >
              Confirm Order Placed with Supplier
            </Button>
          </div>
        </div>

        <ConfirmOrderModal
          isOpen={showConfirmOrder}
          onClose={() => setShowConfirmOrder(false)}
          onConfirm={doConfirmOrder}
          isLoading={isLoading}
          pr={pr}
        />
      </>
    )
  }

  // ── Order placed + confirmed — Purchase Dept: mark delivery ────────────────
  if (isPurchaseDept && pr.status === 'order_placed' && (pr.supplier_reference || pr.order_placed_at)) {
    const isOverdue = pr.required_by && new Date(pr.required_by) < new Date()
    return (
      <>
        <div className="card border-blue-200">
          <div className="px-5 py-4 bg-blue-50 border-b border-blue-100 flex items-center gap-2.5">
            <Truck size={16} className="text-blue-600" />
            <h3 className="font-bold text-sm text-blue-900">Awaiting Delivery</h3>
          </div>
          <div className="p-5 space-y-3">
            {isOverdue && (
              <Alert type="warning" title="Overdue">
                Required-by date was {formatDate(pr.required_by)}. Follow up with supplier.
              </Alert>
            )}
            <div className="space-y-1.5">
              {[
                ['PO Number',     pr.po_number ?? '—'],
                ['Supplier Ref',  pr.supplier_reference ?? '—'],
                ['Order Date',    formatDate(pr.order_placed_at ?? '')],
                ['Expected By',   formatDate(pr.required_by ?? '')],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs">
                  <span className="text-brand-muted font-semibold">{k}</span>
                  <span className="text-brand-dark font-bold">{v}</span>
                </div>
              ))}
            </div>
            <Button
              className="w-full justify-center"
              leftIcon={<Truck size={14} />}
              onClick={() => setShowMarkDelivery(true)}
              disabled={isLoading}
            >
              Record Delivery Update
            </Button>
          </div>
        </div>

        <MarkDeliveryModal
          isOpen={showMarkDelivery}
          onClose={() => setShowMarkDelivery(false)}
          onConfirm={doMarkDelivery}
          isLoading={isLoading}
          pr={pr}
        />
      </>
    )
  }

  // ── Pending acknowledgement — Requester ────────────────────────────────────
  if (isRequester && pr.status === 'pending_ack') {
    return (
      <>
        <div className="card border-accent-orange/50">
          <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center gap-2.5">
            <div className="w-2 h-2 bg-accent-orange rounded-full animate-pulse" />
            <h3 className="font-bold text-sm text-amber-900">Action Required — Acknowledge Receipt</h3>
          </div>
          <div className="p-5 space-y-3">
            <div className="space-y-1.5">
              {[
                ['Delivery Date',   formatDate(pr.delivery_date ?? '')],
                ['Delivery Note',   pr.delivery_note_ref ?? 'N/A'],
                ['Status',
                  pr.delivery_status === 'full'    ? '✅ Full Delivery' :
                  pr.delivery_status === 'partial' ? '⚠ Partial Delivery' : '—'
                ],
                ...(pr.delivery_discrepancy ? [['Discrepancy', pr.delivery_discrepancy]] : []),
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs gap-4">
                  <span className="text-brand-muted font-semibold flex-shrink-0">{k}</span>
                  <span className="text-brand-dark font-semibold text-right">{v}</span>
                </div>
              ))}
            </div>
            <Button
              className="w-full justify-center"
              leftIcon={<ClipboardCheck size={14} />}
              onClick={() => setShowAcknowledge(true)}
              disabled={isLoading}
            >
              Acknowledge Receipt
            </Button>
          </div>
        </div>

        <AcknowledgeModal
          isOpen={showAcknowledge}
          onClose={() => setShowAcknowledge(false)}
          onConfirm={doAcknowledge}
          isLoading={isLoading}
          pr={pr}
        />
      </>
    )
  }

  // ── Delivery issue ─────────────────────────────────────────────────────────
  if (pr.status === 'delivery_issue') {
    return (
      <div className="card border-red-300">
        <div className="px-5 py-4 bg-red-50 border-b border-red-200">
          <h3 className="font-bold text-sm text-red-800 flex items-center gap-2">
            <AlertCircle size={15} />
            Delivery Issue Reported
          </h3>
        </div>
        <div className="p-5 space-y-2">
          <p className="text-xs text-brand-muted font-semibold uppercase tracking-wide">Issue Details</p>
          <p className="text-sm text-brand-dark">{pr.ack_note ?? 'No details provided'}</p>
          <p className="text-xs text-brand-muted mt-2">
            Reported on {formatDate(pr.ack_date ?? '')} · Purchase Department notified
          </p>
        </div>
      </div>
    )
  }

  // ── Completed ──────────────────────────────────────────────────────────────
  if (pr.status === 'completed') {
    return (
      <div className="card border-green-200 bg-green-50/30">
        <div className="px-5 py-4 border-b border-green-200">
          <h3 className="font-bold text-sm text-green-800 flex items-center gap-2">
            <CalendarCheck size={15} />
            Request Completed
          </h3>
        </div>
        <div className="p-5 space-y-1.5">
          {[
            ['Acknowledged By',  pr.requester?.full_name ?? '—'],
            ['Date',             formatDate(pr.ack_date ?? '')],
            ...(pr.ack_note ? [['Note', pr.ack_note]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between text-xs gap-4">
              <span className="text-brand-muted font-semibold flex-shrink-0">{k}</span>
              <span className="text-green-800 font-semibold text-right">{v}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Pending ack — Purchase Dept view (read only) ───────────────────────────
  if (isPurchaseDept && pr.status === 'pending_ack') {
    return (
      <div className="card border-amber-200">
        <div className="card-body">
          <Alert type="warning" title="Awaiting Requester Acknowledgement">
            Items delivered on {formatDate(pr.delivery_date ?? '')}. Waiting for requester to confirm receipt.
          </Alert>
        </div>
      </div>
    )
  }

  return null
}
