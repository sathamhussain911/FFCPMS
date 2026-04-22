import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Plus, Trash2, ArrowLeft, Send, Save, Info,
  Upload, X, FileText, AlertCircle, ChevronDown, ChevronUp,
} from 'lucide-react'
import { useCreatePR, useUpdatePR, usePurchaseRequest } from '@/hooks/usePurchaseRequests'
import { useAuthStore } from '@/hooks/useAuth'
import { Button, Alert, PageLoader, Spinner } from '@/components/ui'
import { DEPARTMENTS, UNITS, formatAED } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Priority } from '@/types'

// ─── Validation schema ────────────────────────────────────────────────────────
const itemSchema = z.object({
  name:                 z.string().min(1, 'Item name is required'),
  description:          z.string().default(''),
  quantity:             z.coerce.number().min(0.001, 'Quantity must be greater than 0'),
  unit:                 z.string().min(1, 'Unit is required'),
  estimated_unit_price: z.coerce.number().min(0, 'Price must be 0 or more'),
})

const schema = z.object({
  title:        z.string().min(3, 'Title must be at least 3 characters'),
  department:   z.string().min(1, 'Department is required'),
  priority:     z.enum(['low', 'medium', 'high', 'urgent']),
  justification:z.string().min(10, 'Please provide a justification (at least 10 characters)'),
  required_by:  z.string().min(1, 'Required-by date is required'),
  notes:        z.string().default(''),
  items:        z.array(itemSchema).min(1, 'At least one item is required'),
})

type FormData = z.infer<typeof schema>

const PRIORITY_OPTIONS: { value: Priority; label: string; description: string }[] = [
  { value: 'low',    label: 'Low',    description: 'No immediate urgency' },
  { value: 'medium', label: 'Medium', description: 'Needed within 2-4 weeks' },
  { value: 'high',   label: 'High',   description: 'Needed within 1 week' },
  { value: 'urgent', label: 'Urgent', description: 'Needed immediately' },
]

// ─── Line item row ────────────────────────────────────────────────────────────
function ItemRow({
  index, control, register, errors, watch, remove, isOnly,
}: {
  index: number
  control: ReturnType<typeof useForm<FormData>>['control']
  register: ReturnType<typeof useForm<FormData>>['register']
  errors: ReturnType<typeof useForm<FormData>>['formState']['errors']
  watch: ReturnType<typeof useForm<FormData>>['watch']
  remove: (i: number) => void
  isOnly: boolean
}) {
  const qty   = watch(`items.${index}.quantity`) ?? 0
  const price = watch(`items.${index}.estimated_unit_price`) ?? 0
  const lineTotal = (Number(qty) || 0) * (Number(price) || 0)

  return (
    <div className="bg-brand-bg rounded-xl p-4 border border-brand-border relative group">
      {/* Remove button */}
      {!isOnly && (
        <button
          type="button"
          onClick={() => remove(index)}
          className="absolute top-3 right-3 text-brand-muted hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1 rounded-lg hover:bg-red-50"
        >
          <Trash2 size={15} />
        </button>
      )}

      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 bg-brand-logo/15 rounded-md flex items-center justify-center">
          <span className="text-xs font-bold text-brand-logo">{index + 1}</span>
        </div>
        <span className="text-xs font-semibold text-brand-muted uppercase tracking-wide">Item {index + 1}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Name */}
        <div className="md:col-span-4">
          <label className="form-label">Item Name <span className="text-red-500">*</span></label>
          <input
            {...register(`items.${index}.name`)}
            placeholder="e.g. Dell Laptop, Office Chair..."
            className={cn('form-input', errors.items?.[index]?.name && 'border-red-400')}
          />
          {errors.items?.[index]?.name && (
            <p className="form-error">{errors.items[index]?.name?.message}</p>
          )}
        </div>

        {/* Description */}
        <div className="md:col-span-4">
          <label className="form-label">Description / Spec</label>
          <input
            {...register(`items.${index}.description`)}
            placeholder="Model, specs, colour, size..."
            className="form-input"
          />
        </div>

        {/* Qty */}
        <div className="md:col-span-1">
          <label className="form-label">Qty <span className="text-red-500">*</span></label>
          <input
            type="number"
            step="0.001"
            {...register(`items.${index}.quantity`)}
            className={cn('form-input text-center', errors.items?.[index]?.quantity && 'border-red-400')}
          />
        </div>

        {/* Unit */}
        <div className="md:col-span-1">
          <label className="form-label">Unit</label>
          <select {...register(`items.${index}.unit`)} className="form-input bg-white">
            {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>

        {/* Unit price */}
        <div className="md:col-span-2">
          <label className="form-label">Est. Unit Price (AED) <span className="text-red-500">*</span></label>
          <input
            type="number"
            step="0.01"
            {...register(`items.${index}.estimated_unit_price`)}
            placeholder="0.00"
            className={cn('form-input', errors.items?.[index]?.estimated_unit_price && 'border-red-400')}
          />
        </div>
      </div>

      {/* Line total */}
      <div className="flex justify-end mt-2">
        <span className="text-xs text-brand-muted">
          Line Total:{' '}
          <span className="font-bold text-brand-dark">{formatAED(lineTotal)}</span>
        </span>
      </div>
    </div>
  )
}

// ─── Main form component ──────────────────────────────────────────────────────
export function NewRequestPage() {
  const { id } = useParams<{ id?: string }>()
  const isEditing = !!id
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { create, isSubmitting: isCreating } = useCreatePR()
  const { update, isSubmitting: isUpdating } = useUpdatePR()
  const { request: existingPR, isLoading: loadingPR } = usePurchaseRequest(id)
  const isSubmitting = isCreating || isUpdating

  const [submitAction, setSubmitAction] = useState<'draft' | 'submit' | null>(null)
  const [showAttachInfo, setShowAttachInfo] = useState(false)

  const {
    register, control, handleSubmit, watch, reset,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      department: user?.department ?? '',
      priority: 'medium',
      justification: '',
      required_by: '',
      notes: '',
      items: [{ name: '', description: '', quantity: 1, unit: 'Unit', estimated_unit_price: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })

  // Pre-fill form when editing an existing draft
  useEffect(() => {
    if (isEditing && existingPR && existingPR.status === 'draft') {
      reset({
        title:         existingPR.title,
        department:    existingPR.department,
        priority:      existingPR.priority,
        justification: existingPR.justification,
        required_by:   existingPR.required_by,
        notes:         existingPR.notes ?? '',
        items:         existingPR.items.map(i => ({
          name:                 i.name,
          description:          i.description,
          quantity:             i.quantity,
          unit:                 i.unit,
          estimated_unit_price: i.estimated_unit_price,
        })),
      })
    }
  }, [existingPR, isEditing, reset])

  const watchedItems = watch('items')
  const grandTotal = watchedItems.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.estimated_unit_price) || 0), 0
  )

  const onSubmit = async (data: FormData, action: 'draft' | 'submit') => {
    const submitNow = action === 'submit'
    let result
    if (isEditing && id) {
      result = await update(id, data, submitNow)
    } else {
      result = await create(data, submitNow)
    }
    if (result) navigate(`/requests/${result.id}`)
  }

  if (isEditing && loadingPR) return <PageLoader message="Loading request..." />
  if (isEditing && existingPR && existingPR.status !== 'draft') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <Alert type="warning" title="Cannot Edit">
          This request is no longer in draft status and cannot be edited.
        </Alert>
        <Button variant="outline" leftIcon={<ArrowLeft size={15} />} onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </div>
    )
  }

  if (!user?.manager_id) {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="No Line Manager Assigned">
          Your account does not have a line manager assigned. Purchase requests require manager approval.
          Please contact your IT Administrator to have a manager linked to your account.
        </Alert>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Page header */}
      <div className="flex items-center gap-4 mb-7">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-xl border border-brand-border flex items-center justify-center text-brand-muted hover:bg-brand-light hover:text-brand-dark transition-colors"
        >
          <ArrowLeft size={17} />
        </button>
        <div>
          <h1 className="page-title">{isEditing ? 'Edit Purchase Request' : 'New Purchase Request'}</h1>
          <p className="page-subtitle">
            {isEditing ? `Editing draft ${existingPR?.pr_number}` : 'Fill in the details below and save as draft or submit for approval'}
          </p>
        </div>
      </div>

      <form onSubmit={e => e.preventDefault()} className="space-y-5">

        {/* ── Section 1: Request Details ── */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-brand-dark text-sm flex items-center gap-2">
              <span className="w-6 h-6 bg-brand-logo text-white rounded-md flex items-center justify-center text-xs font-bold">1</span>
              Request Details
            </h3>
          </div>
          <div className="card-body space-y-0">
            {/* Title */}
            <div className="form-group">
              <label className="form-label">Request Title <span className="text-red-500">*</span></label>
              <input
                {...register('title')}
                placeholder="e.g. Laptops for New IT Staff, Cold Storage Packaging Q2..."
                className={cn('form-input', errors.title && 'border-red-400')}
              />
              {errors.title && <p className="form-error">{errors.title.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Department */}
              <div className="form-group">
                <label className="form-label">Department <span className="text-red-500">*</span></label>
                <select {...register('department')} className={cn('form-input bg-white', errors.department && 'border-red-400')}>
                  <option value="">Select department...</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                {errors.department && <p className="form-error">{errors.department.message}</p>}
              </div>

              {/* Required by */}
              <div className="form-group">
                <label className="form-label">Required By <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  {...register('required_by')}
                  min={new Date().toISOString().split('T')[0]}
                  className={cn('form-input', errors.required_by && 'border-red-400')}
                />
                {errors.required_by && <p className="form-error">{errors.required_by.message}</p>}
              </div>

              {/* Priority */}
              <div className="form-group">
                <label className="form-label">Priority <span className="text-red-500">*</span></label>
                <select {...register('priority')} className="form-input bg-white">
                  {PRIORITY_OPTIONS.map(p => (
                    <option key={p.value} value={p.value}>{p.label} — {p.description}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Justification */}
            <div className="form-group">
              <label className="form-label">
                Business Justification / Purpose <span className="text-red-500">*</span>
              </label>
              <textarea
                {...register('justification')}
                rows={3}
                placeholder="Explain why this purchase is needed, what business need it addresses, and any consequences of not purchasing..."
                className={cn('form-input resize-y', errors.justification && 'border-red-400')}
              />
              {errors.justification && <p className="form-error">{errors.justification.message}</p>}
            </div>

            {/* Notes */}
            <div className="form-group mb-0">
              <label className="form-label">Notes / Special Requirements</label>
              <textarea
                {...register('notes')}
                rows={2}
                placeholder="Any additional notes, preferred vendors, specifications, delivery instructions..."
                className="form-input resize-y"
              />
            </div>
          </div>
        </div>

        {/* ── Section 2: Items ── */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-brand-dark text-sm flex items-center gap-2">
              <span className="w-6 h-6 bg-brand-logo text-white rounded-md flex items-center justify-center text-xs font-bold">2</span>
              Items Required
              <span className="badge bg-brand-light text-brand-logo">{fields.length} item{fields.length !== 1 ? 's' : ''}</span>
            </h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Plus size={13} />}
              onClick={() => append({ name: '', description: '', quantity: 1, unit: 'Unit', estimated_unit_price: 0 })}
            >
              Add Item
            </Button>
          </div>
          <div className="card-body space-y-3">
            {errors.items?.root && (
              <Alert type="danger">{errors.items.root.message}</Alert>
            )}
            {fields.map((field, index) => (
              <ItemRow
                key={field.id}
                index={index}
                control={control}
                register={register}
                errors={errors}
                watch={watch}
                remove={remove}
                isOnly={fields.length === 1}
              />
            ))}

            {/* Grand total */}
            <div className="flex justify-end pt-2 border-t border-brand-border">
              <div className="text-right">
                <p className="text-xs text-brand-muted uppercase tracking-wide font-semibold mb-0.5">
                  Total Estimated Value
                </p>
                <p className="font-display text-2xl font-bold text-brand-dark">
                  {formatAED(grandTotal)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Section 3: Attachments ── */}
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-brand-dark text-sm flex items-center gap-2">
              <span className="w-6 h-6 bg-brand-logo text-white rounded-md flex items-center justify-center text-xs font-bold">3</span>
              Supporting Documents
              <span className="text-xs font-normal text-brand-muted">(optional)</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAttachInfo(!showAttachInfo)}
              className="text-brand-muted hover:text-brand-dark"
            >
              <Info size={15} />
            </button>
          </div>
          <div className="card-body">
            {showAttachInfo && (
              <Alert type="info" title="About Attachments">
                You can attach quotations, product brochures, or supporting documents after submitting
                the request, from the request detail page.
              </Alert>
            )}
            <div className="border-2 border-dashed border-brand-border rounded-xl p-8 text-center bg-brand-bg/50">
              <Upload size={24} className="text-brand-muted/50 mx-auto mb-2" />
              <p className="text-sm font-semibold text-brand-dark mb-1">Attachments available after submission</p>
              <p className="text-xs text-brand-muted">
                Once submitted, you can attach PDF quotes, images, or documents from the request detail page.
              </p>
            </div>
          </div>
        </div>

        {/* ── Action buttons ── */}
        <div className="card">
          <div className="card-body">
            <div className="flex items-start justify-between gap-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex-1">
                <div className="flex items-start gap-3">
                  <AlertCircle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-amber-800 mb-0.5">Before submitting</p>
                    <p className="text-xs text-amber-700 leading-relaxed">
                      Once submitted, this request will go to your line manager for approval.
                      Save as draft if you need to make further changes first.
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 flex-shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<Save size={15} />}
                  loading={isSubmitting && submitAction === 'draft'}
                  disabled={isSubmitting}
                  onClick={() => { setSubmitAction('draft'); handleSubmit(d => onSubmit(d, 'draft'))() }}
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  leftIcon={<Send size={15} />}
                  loading={isSubmitting && submitAction === 'submit'}
                  disabled={isSubmitting}
                  onClick={() => { setSubmitAction('submit'); handleSubmit(d => onSubmit(d, 'submit'))() }}
                >
                  Submit for Approval
                </Button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
