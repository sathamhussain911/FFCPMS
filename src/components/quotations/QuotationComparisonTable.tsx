import { useState } from 'react'
import {
  Star, Trash2, CheckCircle2, AlertCircle, TrendingDown,
  Clock, CreditCard, Calendar, MessageSquare, Check,
} from 'lucide-react'
import { Button, Alert } from '@/components/ui'
import { formatAED, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Quotation } from '@/types'

// ─── Score quotation for visual ranking ───────────────────────────────────────
function scoreQuotation(q: Quotation, allQuotations: Quotation[]): {
  priceRank: number
  isLowestPrice: boolean
  isFastest: boolean
  isRecommended: boolean
} {
  const sorted = [...allQuotations].sort((a, b) => a.total_amount - b.total_amount)
  const priceRank = sorted.findIndex(x => x.id === q.id) + 1
  const isLowestPrice = priceRank === 1

  // Try to parse lead time days for comparison
  const parseDays = (lt: string) => {
    const match = lt.match(/(\d+)/)
    return match ? parseInt(match[1]) : 999
  }
  const fastestDays = Math.min(...allQuotations.map(x => parseDays(x.delivery_lead_time)))
  const isFastest = parseDays(q.delivery_lead_time) === fastestDays

  return { priceRank, isLowestPrice, isFastest, isRecommended: q.is_recommended }
}

// ─── Single quotation card ────────────────────────────────────────────────────
function QuotationCard({
  quotation,
  allQuotations,
  isSelected,
  canSelect,
  canDelete,
  canSetRecommended,
  onSelect,
  onDelete,
  onSetRecommended,
}: {
  quotation: Quotation
  allQuotations: Quotation[]
  isSelected: boolean
  canSelect: boolean
  canDelete: boolean
  canSetRecommended: boolean
  onSelect?: (id: string) => void
  onDelete?: (id: string) => void
  onSetRecommended?: (id: string) => void
}) {
  const { isLowestPrice, isFastest, isRecommended } = scoreQuotation(quotation, allQuotations)

  return (
    <div className={cn(
      'rounded-xl border-2 overflow-hidden transition-all duration-200 flex flex-col',
      isSelected
        ? 'border-brand-logo shadow-md'
        : isRecommended
        ? 'border-accent-orange/50'
        : 'border-brand-border',
      canSelect && !isSelected && 'hover:border-brand-logo/50 cursor-pointer',
    )}
      onClick={() => canSelect && onSelect?.(quotation.id)}
    >
      {/* Card header */}
      <div className={cn(
        'px-4 py-3 flex items-start justify-between',
        isSelected ? 'bg-brand-logo' : isRecommended ? 'bg-amber-50' : 'bg-brand-bg',
      )}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-0.5">
            {isSelected && (
              <span className="flex items-center gap-1 badge bg-white text-brand-logo text-[10px]">
                <Check size={10} />Selected
              </span>
            )}
            {isRecommended && !isSelected && (
              <span className="flex items-center gap-1 badge bg-accent-orange/20 text-accent-dark text-[10px]">
                <Star size={10} fill="currentColor" />Recommended
              </span>
            )}
            {isLowestPrice && (
              <span className="flex items-center gap-1 badge bg-green-100 text-green-700 text-[10px]">
                <TrendingDown size={10} />Lowest Price
              </span>
            )}
            {isFastest && (
              <span className="flex items-center gap-1 badge bg-blue-100 text-blue-700 text-[10px]">
                <Clock size={10} />Fastest
              </span>
            )}
          </div>
          <p className={cn(
            'font-bold text-sm truncate',
            isSelected ? 'text-white' : 'text-brand-dark'
          )}>
            {quotation.vendor_name}
          </p>
          <p className={cn(
            'text-xs truncate',
            isSelected ? 'text-white/70' : 'text-brand-muted'
          )}>
            {quotation.vendor_contact}
            {quotation.vendor_email && ` · ${quotation.vendor_email}`}
          </p>
        </div>

        {/* Action buttons */}
        {(canDelete || canSetRecommended) && (
          <div className="flex items-center gap-1.5 ml-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
            {canSetRecommended && !quotation.is_recommended && (
              <button
                onClick={() => onSetRecommended?.(quotation.id)}
                title="Mark as recommended"
                className="p-1.5 rounded-lg text-brand-muted hover:text-accent-orange hover:bg-amber-50 transition-colors"
              >
                <Star size={14} />
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => onDelete?.(quotation.id)}
                title="Remove quotation"
                className="p-1.5 rounded-lg text-brand-muted hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Price highlight */}
      <div className={cn(
        'px-4 py-3 border-b border-brand-border',
        isSelected ? 'bg-brand-light' : 'bg-white'
      )}>
        <p className="text-xs text-brand-muted font-semibold uppercase tracking-wide mb-0.5">Total Quoted Amount</p>
        <p className={cn('font-display text-2xl font-bold', isSelected ? 'text-brand-green' : 'text-brand-dark')}>
          {formatAED(quotation.total_amount)}
        </p>
        <p className="text-xs text-brand-muted mt-0.5">
          Unit price: {formatAED(quotation.unit_price)}
        </p>
      </div>

      {/* Details */}
      <div className="px-4 py-3 flex-1 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <Clock size={13} className="text-brand-muted mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-[10px] text-brand-muted font-semibold uppercase tracking-wide">Lead Time</p>
            <p className="text-sm font-semibold text-brand-dark">{quotation.delivery_lead_time}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <CreditCard size={13} className="text-brand-muted mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-[10px] text-brand-muted font-semibold uppercase tracking-wide">Payment Terms</p>
            <p className="text-sm font-semibold text-brand-dark">{quotation.payment_terms}</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Calendar size={13} className="text-brand-muted mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-[10px] text-brand-muted font-semibold uppercase tracking-wide">Valid Until</p>
            <p className="text-sm font-semibold text-brand-dark">{formatDate(quotation.validity_date)}</p>
          </div>
        </div>
        {quotation.notes && (
          <div className="flex items-start gap-2.5">
            <MessageSquare size={13} className="text-brand-muted mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-[10px] text-brand-muted font-semibold uppercase tracking-wide">Notes</p>
              <p className="text-xs text-brand-muted leading-relaxed">{quotation.notes}</p>
            </div>
          </div>
        )}
      </div>

      {/* Select button for requester */}
      {canSelect && (
        <div className="px-4 pb-4" onClick={e => e.stopPropagation()}>
          <button
            onClick={() => onSelect?.(quotation.id)}
            className={cn(
              'w-full py-2.5 rounded-lg text-sm font-bold transition-all border-2',
              isSelected
                ? 'bg-brand-logo text-white border-brand-logo'
                : 'bg-white text-brand-logo border-brand-logo hover:bg-brand-light'
            )}
          >
            {isSelected ? '✓ Selected' : 'Select This Vendor'}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Comparison table (list view for many quotations) ─────────────────────────
function ComparisonTable({
  quotations,
  selectedId,
  canSelect,
  onSelect,
}: {
  quotations: Quotation[]
  selectedId?: string
  canSelect: boolean
  onSelect?: (id: string) => void
}) {
  const lowestPrice = Math.min(...quotations.map(q => q.total_amount))

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            {canSelect && <th className="w-10"></th>}
            <th>Vendor</th>
            <th className="text-right">Unit Price</th>
            <th className="text-right">Total (AED)</th>
            <th>Lead Time</th>
            <th>Payment</th>
            <th>Valid Until</th>
            <th>Flags</th>
          </tr>
        </thead>
        <tbody>
          {quotations.map(q => {
            const { isLowestPrice, isFastest, isRecommended } = scoreQuotation(q, quotations)
            const isSelected = q.id === selectedId
            return (
              <tr
                key={q.id}
                className={cn(
                  isSelected ? 'bg-brand-light' : '',
                  canSelect && 'cursor-pointer'
                )}
                onClick={() => canSelect && onSelect?.(q.id)}
              >
                {canSelect && (
                  <td>
                    <div className={cn(
                      'w-5 h-5 rounded-full border-2 flex items-center justify-center',
                      isSelected ? 'border-brand-logo bg-brand-logo' : 'border-brand-border'
                    )}>
                      {isSelected && <Check size={11} className="text-white" strokeWidth={3} />}
                    </div>
                  </td>
                )}
                <td>
                  <p className="font-bold text-brand-dark">{q.vendor_name}</p>
                  <p className="text-xs text-brand-muted">{q.vendor_contact}</p>
                </td>
                <td className="text-right">{formatAED(q.unit_price)}</td>
                <td className="text-right">
                  <span className={cn(
                    'font-bold',
                    q.total_amount === lowestPrice ? 'text-brand-green' : 'text-brand-dark'
                  )}>
                    {formatAED(q.total_amount)}
                  </span>
                </td>
                <td>{q.delivery_lead_time}</td>
                <td>{q.payment_terms}</td>
                <td>{formatDate(q.validity_date)}</td>
                <td>
                  <div className="flex gap-1 flex-wrap">
                    {isRecommended && <Star size={13} className="text-accent-orange" fill="currentColor" />}
                    {isLowestPrice && <TrendingDown size={13} className="text-green-600" />}
                    {isFastest && <Clock size={13} className="text-blue-600" />}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ─── Main exported component ──────────────────────────────────────────────────
interface QuotationComparisonTableProps {
  quotations: Quotation[]
  selectedQuotationId?: string | null
  viewMode: 'cards' | 'table'

  // Purchase Executive controls
  canDelete?: boolean
  canSetRecommended?: boolean
  onDelete?: (id: string) => void
  onSetRecommended?: (id: string) => void

  // Requester selection
  canSelect?: boolean
  onSelect?: (id: string) => void
}

export function QuotationComparisonTable({
  quotations,
  selectedQuotationId,
  viewMode,
  canDelete, canSetRecommended, onDelete, onSetRecommended,
  canSelect, onSelect,
}: QuotationComparisonTableProps) {
  if (quotations.length === 0) {
    return (
      <div className="text-center py-10">
        <AlertCircle size={28} className="text-brand-muted/30 mx-auto mb-2" />
        <p className="text-sm text-brand-muted">No quotations added yet</p>
      </div>
    )
  }

  if (viewMode === 'table') {
    return (
      <ComparisonTable
        quotations={quotations}
        selectedId={selectedQuotationId ?? undefined}
        canSelect={!!canSelect}
        onSelect={onSelect}
      />
    )
  }

  return (
    <div className={cn(
      'grid gap-4',
      quotations.length === 1 ? 'grid-cols-1 max-w-xs' :
      quotations.length === 2 ? 'grid-cols-2' :
      quotations.length === 3 ? 'grid-cols-3' :
      'grid-cols-2 xl:grid-cols-4'
    )}>
      {quotations.map(q => (
        <QuotationCard
          key={q.id}
          quotation={q}
          allQuotations={quotations}
          isSelected={q.id === selectedQuotationId}
          canSelect={!!canSelect}
          canDelete={!!canDelete}
          canSetRecommended={!!canSetRecommended}
          onSelect={onSelect}
          onDelete={onDelete}
          onSetRecommended={onSetRecommended}
        />
      ))}
    </div>
  )
}
