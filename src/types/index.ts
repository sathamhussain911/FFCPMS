// ─── User & Auth Types ────────────────────────────────────────────────────────

export type UserRole =
  | 'requester'
  | 'line_manager'
  | 'purchase_executive'
  | 'purchase_department'
  | 'admin'

export interface User {
  id: string
  email: string
  full_name: string
  role: UserRole
  department: string
  avatar_url?: string
  manager_id?: string      // for requesters: their line manager's user id
  is_active: boolean
  created_at: string
}

// ─── Purchase Request Types ───────────────────────────────────────────────────

export type PRStatus =
  | 'draft'
  | 'pending_manager_1'
  | 'quotation_sourcing'
  | 'requester_review'
  | 'pending_manager_2'
  | 'order_placed'
  | 'pending_ack'
  | 'completed'
  | 'rejected'
  | 'delivery_issue'

export type Priority = 'low' | 'medium' | 'high' | 'urgent'

export interface PRItem {
  id: string
  name: string
  description: string
  quantity: number
  unit: string
  estimated_unit_price: number
  total_estimated: number
}

export interface Attachment {
  id: string
  name: string
  size: number
  url: string
  uploaded_at: string
}

export interface PurchaseRequest {
  id: string
  pr_number: string
  title: string
  department: string
  requester_id: string
  requester?: User
  manager_id: string
  manager?: User
  priority: Priority
  status: PRStatus
  justification: string
  required_by: string
  notes?: string
  items: PRItem[]
  total_estimated: number
  attachments: Attachment[]
  // Manager approval 1
  manager_comment?: string
  rejection_reason?: string
  manager_approved_at?: string
  // Quotations
  quotations: Quotation[]
  selected_quotation_id?: string
  selection_reason?: string
  // Manager approval 2
  second_approval_at?: string
  second_approval_comment?: string
  // PO
  po_number?: string
  order_placed_at?: string
  supplier_reference?: string
  // Delivery
  delivery_status?: 'full' | 'partial' | 'delayed'
  delivery_date?: string
  delivery_note_ref?: string
  delivery_discrepancy?: string
  // Acknowledgement
  ack_status?: 'ok' | 'issue'
  ack_date?: string
  ack_note?: string
  // Meta
  created_at: string
  updated_at: string
  history: HistoryEntry[]
}

// ─── Quotation Types ──────────────────────────────────────────────────────────

export interface Quotation {
  id: string
  pr_id: string
  vendor_name: string
  vendor_contact: string
  vendor_email?: string
  unit_price: number
  total_amount: number
  delivery_lead_time: string
  payment_terms: string
  validity_date: string
  notes?: string
  is_recommended: boolean
  created_at: string
}

// ─── History / Audit Trail ────────────────────────────────────────────────────

export interface HistoryEntry {
  id: string
  action: string
  performed_by: string
  performed_by_name: string
  date: string
  note?: string
}

// ─── Notification Types ───────────────────────────────────────────────────────

export interface Notification {
  id: string
  user_id: string
  pr_id: string
  pr_number?: string
  message: string
  is_read: boolean
  created_at: string
}

// ─── Dashboard / Stats Types ──────────────────────────────────────────────────

export interface DashboardStats {
  total: number
  pending_action: number
  open_prs: number
  completed_this_month: number
  total_spend_aed: number
  by_status: { status: PRStatus; count: number }[]
  by_department: { department: string; count: number; total: number }[]
  monthly_trend: { month: string; count: number; total: number }[]
}

// ─── Form Types ───────────────────────────────────────────────────────────────

export interface NewPRFormData {
  title: string
  department: string
  priority: Priority
  justification: string
  required_by: string
  notes: string
  items: Omit<PRItem, 'id' | 'total_estimated'>[]
}

export interface QuotationFormData {
  vendor_name: string
  vendor_contact: string
  vendor_email: string
  unit_price: number
  total_amount: number
  delivery_lead_time: string
  payment_terms: string
  validity_date: string
  notes: string
  is_recommended: boolean
}

// ─── Auth Store Types ─────────────────────────────────────────────────────────

export interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
}
