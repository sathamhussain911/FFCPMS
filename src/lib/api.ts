import { supabase } from '@/lib/supabase'
import { today } from '@/lib/utils'
import type {
  PurchaseRequest, PRItem, Attachment, HistoryEntry, NewPRFormData, User
} from '@/types'

// ─── helpers ──────────────────────────────────────────────────────────────────

/** Send an in-app notification to a specific user */
async function notify(userId: string, prId: string, prNumber: string, message: string) {
  await supabase.from('notifications').insert({ user_id: userId, pr_id: prId, pr_number: prNumber, message })
}

/** Append a history entry */
async function addHistory(
  prId: string,
  action: string,
  performedBy: string,
  performedByName: string,
  note?: string
) {
  await supabase.from('history_entries').insert({
    pr_id: prId, action, performed_by: performedBy,
    performed_by_name: performedByName, note: note ?? null,
  })
}

// ─── fetch helpers ────────────────────────────────────────────────────────────

/** Assemble a full PurchaseRequest object from raw Supabase rows */
async function assemblePR(raw: Record<string, unknown>): Promise<PurchaseRequest> {
  const prId = raw.id as string

  const [itemsRes, attachRes, quotRes, histRes, reqRes, mgrRes] = await Promise.all([
    supabase.from('pr_items').select('*').eq('pr_id', prId).order('sort_order'),
    supabase.from('attachments').select('*').eq('pr_id', prId),
    supabase.from('quotations').select('*').eq('pr_id', prId).order('created_at'),
    supabase.from('history_entries').select('*').eq('pr_id', prId).order('created_at'),
    supabase.from('users').select('*').eq('id', raw.requester_id).single(),
    supabase.from('users').select('*').eq('id', raw.manager_id).single(),
  ])

  const historyEntries: HistoryEntry[] = (histRes.data ?? []).map((h: Record<string, unknown>) => ({
    id: h.id as string,
    action: h.action as string,
    performed_by: h.performed_by as string,
    performed_by_name: h.performed_by_name as string,
    date: h.created_at as string,
    note: h.note as string | undefined,
  }))

  const attachments: Attachment[] = (attachRes.data ?? []).map((a: Record<string, unknown>) => ({
    id: a.id as string,
    name: a.name as string,
    size: a.size as number,
    url: a.url as string ?? '',
    uploaded_at: a.created_at as string,
  }))

  return {
    ...(raw as unknown as PurchaseRequest),
    items:       (itemsRes.data  ?? []) as PRItem[],
    attachments,
    quotations:  (quotRes.data   ?? []) as PurchaseRequest['quotations'],
    history:     historyEntries,
    requester:   (reqRes.data   ?? undefined) as User | undefined,
    manager:     (mgrRes.data   ?? undefined) as User | undefined,
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Fetch all PRs visible to the current user (RLS handles scoping) */
export async function fetchPurchaseRequests(): Promise<PurchaseRequest[]> {
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  if (!data || data.length === 0) return []

  return Promise.all(data.map(row => assemblePR(row as Record<string, unknown>)))
}

/** Fetch a single PR by ID */
export async function fetchPurchaseRequest(id: string): Promise<PurchaseRequest> {
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return assemblePR(data as Record<string, unknown>)
}

/** Create a new PR (draft or submitted) */
export async function createPurchaseRequest(
  formData: NewPRFormData,
  requesterId: string,
  managerId: string,
  submitNow: boolean
): Promise<PurchaseRequest> {
  // Generate PR number via DB function
  const { data: prNumData } = await supabase.rpc('generate_pr_number')
  const prNumber = prNumData as string

  const totalEstimated = formData.items.reduce(
    (sum, item) => sum + item.quantity * item.estimated_unit_price, 0
  )

  const status = submitNow ? 'pending_manager_1' : 'draft'

  // Insert main record
  const { data: pr, error: prErr } = await supabase
    .from('purchase_requests')
    .insert({
      pr_number:       prNumber,
      title:           formData.title,
      department:      formData.department,
      requester_id:    requesterId,
      manager_id:      managerId,
      priority:        formData.priority,
      status,
      justification:   formData.justification,
      required_by:     formData.required_by,
      notes:           formData.notes || null,
      total_estimated: totalEstimated,
    })
    .select()
    .single()

  if (prErr) throw prErr

  const prId = (pr as Record<string, unknown>).id as string

  // Insert items
  if (formData.items.length > 0) {
    const items = formData.items.map((item, idx) => ({
      pr_id:                prId,
      name:                 item.name,
      description:          item.description,
      quantity:             item.quantity,
      unit:                 item.unit,
      estimated_unit_price: item.estimated_unit_price,
      sort_order:           idx,
    }))
    const { error: itemErr } = await supabase.from('pr_items').insert(items)
    if (itemErr) throw itemErr
  }

  // History
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('full_name').eq('id', requesterId).single()
  const requesterName = (profile as Record<string, unknown> | null)?.full_name as string ?? 'Unknown'

  await addHistory(prId, submitNow ? 'Request Submitted' : 'Draft Saved', requesterId, requesterName)

  // Notify manager if submitted
  if (submitNow && managerId) {
    await notify(managerId, prId, prNumber, `New purchase request requires your approval: ${formData.title} (${prNumber})`)
  }

  return fetchPurchaseRequest(prId)
}

/** Update a draft PR */
export async function updateDraftPR(
  prId: string,
  formData: NewPRFormData,
  requesterId: string,
  submitNow: boolean
): Promise<PurchaseRequest> {
  const totalEstimated = formData.items.reduce(
    (sum, item) => sum + item.quantity * item.estimated_unit_price, 0
  )

  const { error: prErr } = await supabase
    .from('purchase_requests')
    .update({
      title:           formData.title,
      department:      formData.department,
      priority:        formData.priority,
      justification:   formData.justification,
      required_by:     formData.required_by,
      notes:           formData.notes || null,
      total_estimated: totalEstimated,
      status:          submitNow ? 'pending_manager_1' : 'draft',
    })
    .eq('id', prId)

  if (prErr) throw prErr

  // Replace items
  await supabase.from('pr_items').delete().eq('pr_id', prId)
  if (formData.items.length > 0) {
    await supabase.from('pr_items').insert(
      formData.items.map((item, idx) => ({
        pr_id: prId, name: item.name, description: item.description,
        quantity: item.quantity, unit: item.unit,
        estimated_unit_price: item.estimated_unit_price, sort_order: idx,
      }))
    )
  }

  const { data: profile } = await supabase.from('users').select('full_name, manager_id').eq('id', requesterId).single()
  const requesterName = (profile as Record<string, unknown> | null)?.full_name as string ?? 'Unknown'
  const managerId = (profile as Record<string, unknown> | null)?.manager_id as string

  await addHistory(prId, submitNow ? 'Request Submitted' : 'Draft Updated', requesterId, requesterName)

  // Fetch PR number for notification
  const { data: prRow } = await supabase.from('purchase_requests').select('pr_number').eq('id', prId).single()
  const prNumber = (prRow as Record<string, unknown> | null)?.pr_number as string ?? ''

  if (submitNow && managerId) {
    await notify(managerId, prId, prNumber, `New purchase request requires your approval: ${formData.title} (${prNumber})`)
  }

  return fetchPurchaseRequest(prId)
}

/** Upload a file attachment */
export async function uploadAttachment(
  prId: string,
  file: File,
  uploadedBy: string
): Promise<Attachment> {
  const ext = file.name.split('.').pop()
  const storagePath = `attachments/${prId}/${Date.now()}-${file.name}`

  const { error: uploadErr } = await supabase.storage
    .from('pr-attachments')
    .upload(storagePath, file, { contentType: file.type })

  if (uploadErr) throw uploadErr

  const { data: { publicUrl } } = supabase.storage
    .from('pr-attachments')
    .getPublicUrl(storagePath)

  const { data: att, error: attErr } = await supabase
    .from('attachments')
    .insert({
      pr_id: prId, name: file.name, size: file.size,
      mime_type: file.type, storage_path: storagePath,
      url: publicUrl, uploaded_by: uploadedBy,
    })
    .select()
    .single()

  if (attErr) throw attErr
  return {
    id: (att as Record<string, unknown>).id as string,
    name: file.name,
    size: file.size,
    url: publicUrl,
    uploaded_at: today(),
  }
}

/** Delete a file attachment */
export async function deleteAttachment(attachmentId: string, storagePath: string): Promise<void> {
  await supabase.storage.from('pr-attachments').remove([storagePath])
  await supabase.from('attachments').delete().eq('id', attachmentId)
}

/** Dashboard stats for the current user */
export async function fetchDashboardStats(userId: string, role: string) {
  const { data: allPRs } = await supabase
    .from('purchase_requests')
    .select('status, total_estimated, department, created_at, requester_id, manager_id')

  const prs = (allPRs ?? []) as Array<Record<string, unknown>>

  const total = prs.length
  const openStatuses = ['draft', 'pending_manager_1', 'quotation_sourcing', 'requester_review', 'pending_manager_2', 'order_placed', 'pending_ack']
  const open = prs.filter(p => openStatuses.includes(p.status as string)).length

  const thisMonth = new Date().toISOString().slice(0, 7)
  const completedThisMonth = prs.filter(p =>
    p.status === 'completed' && (p.created_at as string).startsWith(thisMonth)
  ).length

  const totalSpend = prs
    .filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + (p.total_estimated as number), 0)

  // Pending action count per role
  let pendingAction = 0
  if (role === 'line_manager') {
    pendingAction = prs.filter(p =>
      p.manager_id === userId &&
      (p.status === 'pending_manager_1' || p.status === 'pending_manager_2')
    ).length
  } else if (role === 'requester') {
    pendingAction = prs.filter(p =>
      p.requester_id === userId &&
      (p.status === 'draft' || p.status === 'requester_review' || p.status === 'pending_ack')
    ).length
  } else if (role === 'purchase_executive') {
    pendingAction = prs.filter(p => p.status === 'quotation_sourcing').length
  } else if (role === 'purchase_department') {
    pendingAction = prs.filter(p =>
      p.status === 'order_placed' || p.status === 'pending_ack'
    ).length
  }

  // By status
  const byStatus: Record<string, number> = {}
  prs.forEach(p => { byStatus[p.status as string] = (byStatus[p.status as string] ?? 0) + 1 })

  // By dept
  const byDept: Record<string, { count: number; total: number }> = {}
  prs.forEach(p => {
    const dept = p.department as string
    if (!byDept[dept]) byDept[dept] = { count: 0, total: 0 }
    byDept[dept].count++
    byDept[dept].total += p.total_estimated as number
  })

  // Monthly trend (last 6 months)
  const monthly: Record<string, { count: number; total: number }> = {}
  prs.forEach(p => {
    const month = (p.created_at as string).slice(0, 7)
    if (!monthly[month]) monthly[month] = { count: 0, total: 0 }
    monthly[month].count++
    monthly[month].total += p.total_estimated as number
  })

  return {
    total,
    pending_action: pendingAction,
    open_prs: open,
    completed_this_month: completedThisMonth,
    total_spend_aed: totalSpend,
    by_status: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    by_department: Object.entries(byDept).map(([department, v]) => ({ department, ...v })),
    monthly_trend: Object.entries(monthly)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, v]) => ({ month, ...v })),
  }
}
