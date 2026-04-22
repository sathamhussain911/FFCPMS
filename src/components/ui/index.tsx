import React from 'react'
import { cn } from '@/lib/utils'
import { STATUS_CONFIG, PRIORITY_CONFIG } from '@/lib/utils'
import type { PRStatus, Priority } from '@/types'
import { X, Loader2, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react'

// ─── Status Badge ─────────────────────────────────────────────────────────────
export function StatusBadge({ status }: { status: PRStatus }) {
  const cfg = STATUS_CONFIG[status]
  if (!cfg) return null
  return (
    <span className={cn('badge', cfg.textClass, cfg.bgClass)}>
      {cfg.label}
    </span>
  )
}

// ─── Priority Badge ───────────────────────────────────────────────────────────
export function PriorityBadge({ priority }: { priority: Priority }) {
  const cfg = PRIORITY_CONFIG[priority]
  if (!cfg) return null
  return (
    <span className={cn('badge', cfg.textClass, cfg.bgClass)}>
      <span className={cn('w-1.5 h-1.5 rounded-full mr-1.5 inline-block', cfg.dotClass)} />
      {cfg.label}
    </span>
  )
}

// ─── Button ───────────────────────────────────────────────────────────────────
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'outline' | 'ghost' | 'orange'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

export function Button({
  children, variant = 'primary', size = 'md',
  loading, leftIcon, rightIcon, className, disabled, ...props
}: ButtonProps) {
  const variantClass = {
    primary: 'btn-primary',
    danger: 'btn-danger',
    outline: 'btn-outline',
    ghost: 'btn-ghost',
    orange: 'btn-orange',
  }[variant]

  const sizeClass = {
    sm: 'btn-sm',
    md: '',
    lg: 'px-6 py-3 text-base',
  }[size]

  return (
    <button
      className={cn('btn', variantClass, sizeClass, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
}

// ─── Input ────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className, ...props }, ref) => (
    <div className="form-group">
      {label && (
        <label className="form-label">
          {label}
          {props.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          className={cn(
            'form-input',
            leftIcon && 'pl-9',
            rightIcon && 'pr-9',
            error && 'border-red-400 focus:border-red-500 focus:ring-red-200',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted">
            {rightIcon}
          </span>
        )}
      </div>
      {error && <p className="form-error">{error}</p>}
      {hint && !error && <p className="text-xs text-brand-muted mt-1">{hint}</p>}
    </div>
  )
)
Input.displayName = 'Input'

// ─── Textarea ─────────────────────────────────────────────────────────────────
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  hint?: string
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, ...props }, ref) => (
    <div className="form-group">
      {label && (
        <label className="form-label">
          {label}
          {props.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        rows={3}
        className={cn(
          'form-input resize-y',
          error && 'border-red-400 focus:border-red-500',
          className
        )}
        {...props}
      />
      {error && <p className="form-error">{error}</p>}
      {hint && !error && <p className="text-xs text-brand-muted mt-1">{hint}</p>}
    </div>
  )
)
Textarea.displayName = 'Textarea'

// ─── Select ───────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
  placeholder?: string
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, placeholder, className, ...props }, ref) => (
    <div className="form-group">
      {label && (
        <label className="form-label">
          {label}
          {props.required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <select
        ref={ref}
        className={cn('form-input bg-white', error && 'border-red-400', className)}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <p className="form-error">{error}</p>}
    </div>
  )
)
Select.displayName = 'Select'

// ─── Modal ────────────────────────────────────────────────────────────────────
interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  footer?: React.ReactNode
}

export function Modal({ isOpen, onClose, title, subtitle, children, size = 'md', footer }: ModalProps) {
  if (!isOpen) return null
  const maxW = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }[size]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={cn('bg-white rounded-xl2 shadow-modal w-full animate-scale-in overflow-hidden', maxW)}>
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-brand-border">
          <div>
            <h3 className="font-display text-lg font-bold text-brand-dark">{title}</h3>
            {subtitle && <p className="text-sm text-brand-muted mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 rounded-lg ml-4 flex-shrink-0">
            <X size={18} />
          </button>
        </div>
        {/* Body */}
        <div className="p-6 max-h-[65vh] overflow-y-auto">{children}</div>
        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 border-t border-brand-border bg-brand-bg flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 24, className }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={cn('animate-spin text-brand-logo', className)} />
}

// ─── Page Loader ──────────────────────────────────────────────────────────────
export function PageLoader({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[300px] gap-4">
      <Spinner size={32} />
      <p className="text-sm text-brand-muted">{message}</p>
    </div>
  )
}

// ─── Empty State ──────────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="text-brand-muted/40 mb-4">{icon}</div>
      <h3 className="font-semibold text-brand-dark text-base mb-1">{title}</h3>
      {description && <p className="text-sm text-brand-muted max-w-sm mb-4">{description}</p>}
      {action}
    </div>
  )
}

// ─── Alert ────────────────────────────────────────────────────────────────────
interface AlertProps {
  type: 'info' | 'success' | 'warning' | 'danger'
  title?: string
  children: React.ReactNode
}

export function Alert({ type, title, children }: AlertProps) {
  const configs = {
    info:    { cls: 'alert-info',    Icon: Info,           iconCls: 'text-blue-500' },
    success: { cls: 'alert-success', Icon: CheckCircle2,   iconCls: 'text-green-600' },
    warning: { cls: 'alert-warning', Icon: AlertTriangle,  iconCls: 'text-amber-500' },
    danger:  { cls: 'alert-danger',  Icon: AlertCircle,    iconCls: 'text-red-500' },
  }
  const { cls, Icon, iconCls } = configs[type]
  return (
    <div className={cls}>
      <Icon size={18} className={cn('flex-shrink-0 mt-0.5', iconCls)} />
      <div>
        {title && <p className="font-semibold text-sm mb-0.5">{title}</p>}
        <div className="text-sm">{children}</div>
      </div>
    </div>
  )
}

// ─── Divider ──────────────────────────────────────────────────────────────────
export function Divider({ label }: { label?: string }) {
  if (!label) return <hr className="border-brand-border my-5" />
  return (
    <div className="flex items-center gap-3 my-5">
      <div className="flex-1 h-px bg-brand-border" />
      <span className="text-xs font-semibold text-brand-muted px-2">{label}</span>
      <div className="flex-1 h-px bg-brand-border" />
    </div>
  )
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
export function Tooltip({ children, text }: { children: React.ReactNode; text: string }) {
  return (
    <div className="relative group inline-flex">
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 bg-brand-dark text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
        {text}
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-brand-dark" />
      </div>
    </div>
  )
}

// ─── Confirmation Dialog ──────────────────────────────────────────────────────
interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmLabel?: string
  variant?: 'danger' | 'primary'
  loading?: boolean
}

export function ConfirmDialog({
  isOpen, onClose, onConfirm, title, message,
  confirmLabel = 'Confirm', variant = 'primary', loading
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant={variant} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
        </>
      }
    >
      <p className="text-sm text-brand-muted">{message}</p>
    </Modal>
  )
}
