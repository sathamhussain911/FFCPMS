import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Star, Info } from 'lucide-react'
import { Modal, Button, Alert } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { QuotationFormData } from '@/types'

const schema = z.object({
  vendor_name:          z.string().min(2, 'Vendor name is required'),
  vendor_contact:       z.string().min(2, 'Contact person is required'),
  vendor_email:         z.string().email('Invalid email').or(z.literal('')),
  unit_price:           z.coerce.number().min(0, 'Price must be 0 or more'),
  total_amount:         z.coerce.number().min(0, 'Total must be 0 or more'),
  delivery_lead_time:   z.string().min(1, 'Lead time is required'),
  payment_terms:        z.string().min(1, 'Payment terms are required'),
  validity_date:        z.string().min(1, 'Validity date is required'),
  notes:                z.string().default(''),
  is_recommended:       z.boolean().default(false),
})

type FormData = z.infer<typeof schema>

const PAYMENT_TERMS = [
  'Advance Payment',
  'Cash on Delivery',
  'Net 15 Days',
  'Net 30 Days',
  'Net 45 Days',
  'Net 60 Days',
  '50% Advance, 50% on Delivery',
  'Letter of Credit',
]

interface AddQuotationModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: QuotationFormData) => Promise<void>
  isLoading: boolean
  quotationNumber: number   // 1-based index of this quotation
  prTotalQty: number        // sum of all item quantities for auto-calc hint
}

export function AddQuotationModal({
  isOpen, onClose, onSubmit, isLoading, quotationNumber, prTotalQty,
}: AddQuotationModalProps) {
  const {
    register, handleSubmit, watch, setValue,
    formState: { errors }, reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      vendor_name: '', vendor_contact: '', vendor_email: '',
      unit_price: 0, total_amount: 0,
      delivery_lead_time: '', payment_terms: '',
      validity_date: '', notes: '', is_recommended: false,
    },
  })

  const unitPrice = watch('unit_price')
  const isRecommended = watch('is_recommended')

  // Auto-calculate total when unit price changes
  const handleUnitPriceChange = (val: string) => {
    const price = parseFloat(val) || 0
    setValue('unit_price', price)
    setValue('total_amount', parseFloat((price * prTotalQty).toFixed(2)))
  }

  const onFormSubmit = async (data: FormData) => {
    await onSubmit(data as QuotationFormData)
    reset()
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Add Quotation ${quotationNumber}`}
      subtitle="Enter the vendor's quotation details below"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button
            loading={isLoading}
            onClick={handleSubmit(onFormSubmit)}
          >
            Save Quotation
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Vendor info */}
        <div>
          <p className="section-title">Vendor Information</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Vendor / Supplier Name <span className="text-red-500">*</span></label>
              <input
                {...register('vendor_name')}
                placeholder="e.g. Gulf Pack Solutions"
                className={cn('form-input', errors.vendor_name && 'border-red-400')}
              />
              {errors.vendor_name && <p className="form-error">{errors.vendor_name.message}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Contact Person <span className="text-red-500">*</span></label>
              <input
                {...register('vendor_contact')}
                placeholder="e.g. Ahmed Al-Rashid"
                className={cn('form-input', errors.vendor_contact && 'border-red-400')}
              />
              {errors.vendor_contact && <p className="form-error">{errors.vendor_contact.message}</p>}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Vendor Email</label>
            <input
              {...register('vendor_email')}
              type="email"
              placeholder="vendor@example.com"
              className={cn('form-input', errors.vendor_email && 'border-red-400')}
            />
            {errors.vendor_email && <p className="form-error">{errors.vendor_email.message}</p>}
          </div>
        </div>

        {/* Pricing */}
        <div>
          <p className="section-title">Pricing & Terms</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">
                Unit Price (AED) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                {...register('unit_price')}
                onChange={e => handleUnitPriceChange(e.target.value)}
                placeholder="0.00"
                className={cn('form-input', errors.unit_price && 'border-red-400')}
              />
              {prTotalQty > 1 && (
                <p className="text-xs text-brand-muted mt-1 flex items-center gap-1">
                  <Info size={11} /> Auto-calculated total for {prTotalQty} units
                </p>
              )}
              {errors.unit_price && <p className="form-error">{errors.unit_price.message}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Total Quoted Amount (AED) <span className="text-red-500">*</span></label>
              <input
                type="number"
                step="0.01"
                {...register('total_amount')}
                placeholder="0.00"
                className={cn('form-input', errors.total_amount && 'border-red-400')}
              />
              {errors.total_amount && <p className="form-error">{errors.total_amount.message}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Delivery Lead Time <span className="text-red-500">*</span></label>
              <input
                {...register('delivery_lead_time')}
                placeholder="e.g. 3 working days"
                className={cn('form-input', errors.delivery_lead_time && 'border-red-400')}
              />
              {errors.delivery_lead_time && <p className="form-error">{errors.delivery_lead_time.message}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Payment Terms <span className="text-red-500">*</span></label>
              <select
                {...register('payment_terms')}
                className={cn('form-input bg-white', errors.payment_terms && 'border-red-400')}
              >
                <option value="">Select terms...</option>
                {PAYMENT_TERMS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              {errors.payment_terms && <p className="form-error">{errors.payment_terms.message}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Quote Valid Until <span className="text-red-500">*</span></label>
              <input
                type="date"
                {...register('validity_date')}
                min={new Date().toISOString().split('T')[0]}
                className={cn('form-input', errors.validity_date && 'border-red-400')}
              />
              {errors.validity_date && <p className="form-error">{errors.validity_date.message}</p>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notes / Remarks</label>
            <textarea
              {...register('notes')}
              rows={2}
              placeholder="Any special conditions, inclusions, exclusions..."
              className="form-input resize-none"
            />
          </div>
        </div>

        {/* Recommendation */}
        <div
          onClick={() => setValue('is_recommended', !isRecommended)}
          className={cn(
            'flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all select-none',
            isRecommended
              ? 'border-accent-orange bg-amber-50'
              : 'border-brand-border bg-brand-bg hover:border-brand-logo'
          )}
        >
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
            isRecommended ? 'bg-accent-orange text-white' : 'bg-white border border-brand-border text-brand-muted'
          )}>
            <Star size={18} fill={isRecommended ? 'currentColor' : 'none'} />
          </div>
          <div>
            <p className={cn('font-bold text-sm', isRecommended ? 'text-amber-900' : 'text-brand-dark')}>
              {isRecommended ? '★ Marked as Recommended' : 'Mark as Recommended Vendor'}
            </p>
            <p className="text-xs text-brand-muted mt-0.5">
              Your recommendation will be visible to the requester when they compare quotations
            </p>
          </div>
          <input type="checkbox" className="hidden" {...register('is_recommended')} />
        </div>
      </div>
    </Modal>
  )
}
