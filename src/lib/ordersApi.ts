import { supabase } from '@/lib/supabase'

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
    .select('pr_number, title, requester_id, manager_id, po_number')
    .eq('id', prId)
    .single()
  if (error) throw new Error(`Failed to fetch request: ${error.message}`)
  if (!data)  throw new Error('Request not found')
  return data as Record<string, string>
}

// ─── Confirm order placed ─────────────────────────────────────────────────────

export async function confirmOrderPlaced(
  prId: string, deptUserId: string, supplierReference: string, notes: string
): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(deptUserId), getPR(prId)])

  const { error } = await supabase.from('purchase_requests').update({
    supplier_reference: supplierReference || null,
    order_placed_at:    new Date().toISOString(),
    order_placed_by:    deptUserId,
  }).eq('id', prId)
  if (error) throw new Error(`Failed to confirm order: ${error.message}`)

  const histNote = [
    `PO: ${pr.po_number}`,
    supplierReference ? `Supplier Ref: ${supplierReference}` : null,
    notes || null,
  ].filter(Boolean).join(' · ')

  await addHistory(prId, 'Order Confirmed with Supplier', deptUserId, actorName, histNote)
  await notify(pr.requester_id, prId, pr.pr_number,
    `Your purchase order ${pr.po_number} has been placed with the supplier for "${pr.title}".`)
}

// ─── Mark delivery ────────────────────────────────────────────────────────────

export type DeliveryStatusType = 'full' | 'partial' | 'delayed'

interface MarkDeliveryPayload {
  prId: string; deptUserId: string; deliveryStatus: DeliveryStatusType
  deliveryNoteRef: string; deliveryDate: string; discrepancy: string
  partialDetails: string; newEta: string
}

export async function markDelivery(payload: MarkDeliveryPayload): Promise<void> {
  const { prId, deptUserId, deliveryStatus, deliveryNoteRef, deliveryDate, discrepancy, partialDetails, newEta } = payload
  const [actorName, pr] = await Promise.all([getActorName(deptUserId), getPR(prId)])

  const newStatus = deliveryStatus === 'delayed' ? 'order_placed' : 'pending_ack'
  const discrepancyText = [
    discrepancy,
    partialDetails ? `Partial details: ${partialDetails}` : null,
    newEta ? `New ETA: ${newEta}` : null,
  ].filter(Boolean).join(' | ')

  const { error } = await supabase.from('purchase_requests').update({
    status:               newStatus,
    delivery_status:      deliveryStatus,
    delivery_date:        deliveryDate || new Date().toISOString().split('T')[0],
    delivery_note_ref:    deliveryNoteRef || null,
    delivery_discrepancy: discrepancyText || null,
  }).eq('id', prId)
  if (error) throw new Error(`Failed to mark delivery: ${error.message}`)

  const actionLabel = { full: 'Full Delivery Received', partial: 'Partial Delivery Received', delayed: 'Delivery Delayed' }[deliveryStatus]
  const histNote = [`DN: ${deliveryNoteRef || 'N/A'}`, discrepancyText || null].filter(Boolean).join(' · ')
  await addHistory(prId, actionLabel, deptUserId, actorName, histNote)

  if (deliveryStatus !== 'delayed') {
    const msg = deliveryStatus === 'full'
      ? `Your items for ${pr.pr_number} have been fully delivered. Please log in to acknowledge receipt.`
      : `A partial delivery has been received for ${pr.pr_number}. Please log in to acknowledge receipt.`
    await notify(pr.requester_id, prId, pr.pr_number, msg)
  } else {
    await notify(pr.requester_id, prId, pr.pr_number,
      `Delivery for ${pr.pr_number} has been delayed${newEta ? `. New ETA: ${newEta}` : ''}. Purchase Department has been informed.`)
  }
}

// ─── Acknowledge receipt ───────────────────────────────────────────────────────

export async function acknowledgeReceipt(
  prId: string, requesterId: string, ackStatus: 'ok' | 'issue', ackNote: string
): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(requesterId), getPR(prId)])

  const newStatus = ackStatus === 'ok' ? 'completed' : 'delivery_issue'
  const { error } = await supabase.from('purchase_requests').update({
    status:     newStatus,
    ack_status: ackStatus,
    ack_date:   new Date().toISOString().split('T')[0],
    ack_note:   ackNote || null,
  }).eq('id', prId)
  if (error) throw new Error(`Failed to acknowledge: ${error.message}`)

  const actionLabel = ackStatus === 'ok'
    ? 'Receipt Acknowledged — Request Completed'
    : 'Delivery Issue Raised by Requester'
  await addHistory(prId, actionLabel, requesterId, actorName, ackNote || undefined)

  const { data: deptUsers } = await supabase.from('users').select('id').eq('role', 'purchase_department').eq('is_active', true)
  const msg = ackStatus === 'ok'
    ? `Request ${pr.pr_number} has been fully completed and acknowledged by the requester.`
    : `Delivery issue reported on ${pr.pr_number} by requester: ${ackNote}`
  for (const u of (deptUsers ?? []) as Array<{ id: string }>) {
    await notify(u.id, prId, pr.pr_number, msg)
  }
  if (ackStatus === 'issue') {
    await notify(pr.manager_id, prId, pr.pr_number, msg)
  }
}

// ─── Queue fetchers ───────────────────────────────────────────────────────────

export async function fetchOrdersQueue() {
  const { data, error } = await supabase.from('purchase_requests').select('*').eq('status', 'order_placed').order('created_at', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function fetchDeliveriesQueue() {
  const { data, error } = await supabase.from('purchase_requests').select('*').in('status', ['pending_ack', 'delivery_issue']).order('delivery_date', { ascending: false })
  if (error) throw error
  return data ?? []
}
