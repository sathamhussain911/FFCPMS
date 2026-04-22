import { supabase } from '@/lib/supabase'

// ─── shared helpers ────────────────────────────────────────────────────────────

async function notify(userId: string, prId: string, prNumber: string, message: string) {
  await supabase.from('notifications').insert({
    user_id: userId, pr_id: prId, pr_number: prNumber, message,
  })
}

async function addHistory(
  prId: string, action: string,
  performedBy: string, performedByName: string, note?: string
) {
  await supabase.from('history_entries').insert({
    pr_id: prId, action,
    performed_by: performedBy,
    performed_by_name: performedByName,
    note: note ?? null,
  })
}

async function getActorName(userId: string): Promise<string> {
  const { data } = await supabase.from('users').select('full_name').eq('id', userId).single()
  return (data as Record<string, string> | null)?.full_name ?? 'Unknown'
}

async function getPR(prId: string) {
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('pr_number, title, requester_id, manager_id')
    .eq('id', prId)
    .single()
  if (error) throw new Error(`Failed to fetch request: ${error.message}`)
  if (!data)  throw new Error('Request not found')
  return data as Record<string, string>
}

// ─── First Manager Approval ────────────────────────────────────────────────────

export async function approveFirst(prId: string, managerId: string, comment: string): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(managerId), getPR(prId)])

  const { error } = await supabase.from('purchase_requests').update({
    status: 'quotation_sourcing',
    manager_comment: comment || null,
    manager_approved_at: new Date().toISOString(),
  }).eq('id', prId)
  if (error) throw new Error(`Approval failed: ${error.message}`)

  await addHistory(prId, 'Approved by Manager (Stage 1)', managerId, actorName, comment || undefined)

  const { data: execUsers } = await supabase
    .from('users').select('id').eq('role', 'purchase_executive').eq('is_active', true)

  const notifMsg = `PR approved — quotations required: ${pr.title} (${pr.pr_number})`
  for (const exec of (execUsers ?? []) as Array<{ id: string }>) {
    await notify(exec.id, prId, pr.pr_number, notifMsg)
  }
  await notify(
    pr.requester_id, prId, pr.pr_number,
    `Your request ${pr.pr_number} was approved by your manager and is now in quotation sourcing.`
  )
}

// ─── First Manager Rejection ───────────────────────────────────────────────────

export async function rejectFirst(prId: string, managerId: string, reason: string): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(managerId), getPR(prId)])

  const { error } = await supabase.from('purchase_requests').update({
    status: 'rejected',
    rejection_reason: reason,
  }).eq('id', prId)
  if (error) throw new Error(`Rejection failed: ${error.message}`)

  await addHistory(prId, 'Rejected by Manager', managerId, actorName, reason)
  await notify(
    pr.requester_id, prId, pr.pr_number,
    `Your request ${pr.pr_number} — "${pr.title}" was rejected. Reason: ${reason}`
  )
}

// ─── Second Manager Approval ───────────────────────────────────────────────────

export async function approveSecond(prId: string, managerId: string, comment: string): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(managerId), getPR(prId)])

  const { data: poNum, error: poErr } = await supabase.rpc('generate_po_number')
  if (poErr) throw new Error(`PO generation failed: ${poErr.message}`)

  const { error } = await supabase.from('purchase_requests').update({
    status: 'order_placed',
    second_approval_at: new Date().toISOString(),
    second_approval_comment: comment || null,
    po_number: poNum as string,
  }).eq('id', prId)
  if (error) throw new Error(`Second approval failed: ${error.message}`)

  await addHistory(prId, 'Second Approval Granted — Order Authorised', managerId, actorName, comment || undefined)

  const { data: deptUsers } = await supabase
    .from('users').select('id').eq('role', 'purchase_department').eq('is_active', true)

  const deptMsg = `PR authorised for ordering: ${pr.title} (${pr.pr_number}) — PO: ${poNum}`
  for (const dept of (deptUsers ?? []) as Array<{ id: string }>) {
    await notify(dept.id, prId, pr.pr_number, deptMsg)
  }
  await notify(
    pr.requester_id, prId, pr.pr_number,
    `Good news! Your request ${pr.pr_number} has been fully approved. Purchase order ${poNum} has been raised.`
  )
}

// ─── Second Manager Rejection ──────────────────────────────────────────────────

export async function rejectSecond(prId: string, managerId: string, reason: string): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(managerId), getPR(prId)])

  const { error } = await supabase.from('purchase_requests').update({
    status: 'requester_review',
    selected_quotation_id: null,
    selection_reason: null,
  }).eq('id', prId)
  if (error) throw new Error(`Return failed: ${error.message}`)

  await addHistory(prId, 'Second Approval Rejected — Returned for Re-evaluation', managerId, actorName, reason)
  await notify(
    pr.requester_id, prId, pr.pr_number,
    `Your quotation selection for ${pr.pr_number} was not approved. Please review and re-select. Reason: ${reason}`
  )
}

// ─── Cancel request ────────────────────────────────────────────────────────────

export async function cancelRequest(prId: string, requesterId: string, reason: string): Promise<void> {
  const [actorName] = await Promise.all([getActorName(requesterId)])

  const { error } = await supabase.from('purchase_requests').update({
    status: 'rejected',
    rejection_reason: `Cancelled by requester: ${reason}`,
  }).eq('id', prId)
  if (error) throw new Error(`Cancel failed: ${error.message}`)

  await addHistory(prId, 'Request Cancelled by Requester', requesterId, actorName, reason)
}

// ─── Fetch approval queue ──────────────────────────────────────────────────────

export async function fetchApprovalQueue(managerId: string) {
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('*')
    .eq('manager_id', managerId)
    .in('status', ['pending_manager_1', 'pending_manager_2'])
    .order('created_at', { ascending: true })
  if (error) throw error
  return data ?? []
}
