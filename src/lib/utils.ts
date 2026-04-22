import { clsx, type ClassValue } from 'clsx'
import type { PRStatus, Priority, UserRole } from '@/types'

// ─── Class name helper ────────────────────────────────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

// ─── Currency formatter ───────────────────────────────────────────────────────
export function formatAED(amount: number): string {
  return new Intl.NumberFormat('en-AE', {
    style: 'currency',
    currency: 'AED',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

// ─── Date formatter ───────────────────────────────────────────────────────────
export function formatDate(dateStr: string): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function today(): string {
  return new Date().toISOString().split('T')[0]
}

// ─── PR Number generator ──────────────────────────────────────────────────────
export function generatePRNumber(count: number): string {
  const year = new Date().getFullYear()
  return `PR-${year}-${String(count).padStart(4, '0')}`
}

export function generatePONumber(count: number): string {
  const year = new Date().getFullYear()
  return `PO-${year}-${String(count).padStart(4, '0')}`
}

// ─── Status configuration ─────────────────────────────────────────────────────
export const STATUS_CONFIG: Record<PRStatus, {
  label: string
  color: string
  bg: string
  textClass: string
  bgClass: string
}> = {
  draft:              { label: 'Draft',                    color: '#6b7280', bg: '#f3f4f6', textClass: 'text-gray-600',    bgClass: 'bg-gray-100' },
  pending_manager_1:  { label: 'Pending Approval',         color: '#92400e', bg: '#fef3c7', textClass: 'text-amber-800',   bgClass: 'bg-amber-100' },
  quotation_sourcing: { label: 'Quotation Sourcing',       color: '#1d4ed8', bg: '#dbeafe', textClass: 'text-blue-700',    bgClass: 'bg-blue-100' },
  requester_review:   { label: 'Requester Review',         color: '#6d28d9', bg: '#ede9fe', textClass: 'text-violet-700',  bgClass: 'bg-violet-100' },
  pending_manager_2:  { label: '2nd Manager Approval',     color: '#92400e', bg: '#fef3c7', textClass: 'text-amber-800',   bgClass: 'bg-amber-100' },
  order_placed:       { label: 'Order Placed',             color: '#065f46', bg: '#d1fae5', textClass: 'text-emerald-800', bgClass: 'bg-emerald-100' },
  pending_ack:        { label: 'Pending Acknowledgement',  color: '#c2410c', bg: '#fff7ed', textClass: 'text-orange-700',  bgClass: 'bg-orange-100' },
  completed:          { label: 'Completed',                color: '#14532d', bg: '#dcfce7', textClass: 'text-green-900',   bgClass: 'bg-green-100' },
  rejected:           { label: 'Rejected',                 color: '#991b1b', bg: '#fee2e2', textClass: 'text-red-800',     bgClass: 'bg-red-100' },
  delivery_issue:     { label: 'Delivery Issue',           color: '#991b1b', bg: '#fee2e2', textClass: 'text-red-800',     bgClass: 'bg-red-100' },
}

// ─── Priority configuration ───────────────────────────────────────────────────
export const PRIORITY_CONFIG: Record<Priority, {
  label: string
  textClass: string
  bgClass: string
  dotClass: string
}> = {
  low:    { label: 'Low',    textClass: 'text-gray-600',   bgClass: 'bg-gray-100',   dotClass: 'bg-gray-400' },
  medium: { label: 'Medium', textClass: 'text-blue-700',   bgClass: 'bg-blue-100',   dotClass: 'bg-blue-500' },
  high:   { label: 'High',   textClass: 'text-orange-700', bgClass: 'bg-orange-100', dotClass: 'bg-orange-500' },
  urgent: { label: 'Urgent', textClass: 'text-red-700',    bgClass: 'bg-red-100',    dotClass: 'bg-red-500' },
}

// ─── Role configuration ───────────────────────────────────────────────────────
export const ROLE_CONFIG: Record<UserRole, { label: string; color: string }> = {
  requester:           { label: 'Requester',           color: '#6b7280' },
  line_manager:        { label: 'Line Manager',         color: '#1d4ed8' },
  purchase_executive:  { label: 'Purchase Executive',   color: '#7c3aed' },
  purchase_department: { label: 'Purchase Department',  color: '#065f46' },
  admin:               { label: 'Administrator',        color: '#92400e' },
}

// ─── Workflow stages ──────────────────────────────────────────────────────────
export const WORKFLOW_STAGES = [
  { key: 'draft',              label: 'Draft' },
  { key: 'pending_manager_1',  label: 'Manager Approval' },
  { key: 'quotation_sourcing', label: 'Quotation Sourcing' },
  { key: 'requester_review',   label: 'Requester Review' },
  { key: 'pending_manager_2',  label: '2nd Approval' },
  { key: 'order_placed',       label: 'Order Placed' },
  { key: 'pending_ack',        label: 'Delivered' },
  { key: 'completed',          label: 'Completed' },
]

export const STATUS_TO_STAGE_INDEX: Record<string, number> = {
  draft: 0,
  pending_manager_1: 1,
  quotation_sourcing: 2,
  requester_review: 3,
  pending_manager_2: 4,
  order_placed: 5,
  pending_ack: 6,
  delivered: 6,
  completed: 7,
  rejected: 1,
  delivery_issue: 6,
}

// ─── Departments ──────────────────────────────────────────────────────────────
export const DEPARTMENTS = [
  'Information Technology',
  'Operations',
  'Administration',
  'Retail Operations',
  'Finance & Accounts',
  'Human Resources',
  'Logistics & Warehouse',
  'Marketing',
  'Quality Control',
  'Executive',
]

// ─── Units ────────────────────────────────────────────────────────────────────
export const UNITS = [
  'Unit', 'Pcs', 'Box', 'Carton', 'Set', 'Kg', 'Litre',
  'Metre', 'Roll', 'Pack', 'Pair', 'Sheet', 'Bottle',
]
