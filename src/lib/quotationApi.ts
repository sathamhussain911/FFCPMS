import { supabase } from '@/lib/supabase'
import type { QuotationFormData } from '@/types'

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

// ─── Add quotation ─────────────────────────────────────────────────────────────

export async function addQuotation(prId: string, executorId: string, form: QuotationFormData): Promise<string> {
  if (form.is_recommended) {
    await supabase.from('quotations').update({ is_recommended: false }).eq('pr_id', prId)
  }

  const { data, error } = await supabase.from('quotations').insert({
    pr_id:              prId,
    vendor_name:        form.vendor_name,
    vendor_contact:     form.vendor_contact,
    vendor_email:       form.vendor_email || null,
    unit_price:         form.unit_price,
    total_amount:       form.total_amount,
    delivery_lead_time: form.delivery_lead_time,
    payment_terms:      form.payment_terms,
    validity_date:      form.validity_date,
    notes:              form.notes || null,
    is_recommended:     form.is_recommended,
    created_by:         executorId,
  }).select('id').single()

  if (error) throw new Error(`Failed to add quotation: ${error.message}`)
  return (data as Record<string, string>).id
}

// ─── Delete quotation ──────────────────────────────────────────────────────────

export async function deleteQuotation(quotationId: string): Promise<void> {
  const { error } = await supabase.from('quotations').delete().eq('id', quotationId)
  if (error) throw new Error(`Failed to delete quotation: ${error.message}`)
}

// ─── Set recommended ───────────────────────────────────────────────────────────

export async function setRecommendedQuotation(prId: string, quotationId: string): Promise<void> {
  await supabase.from('quotations').update({ is_recommended: false }).eq('pr_id', prId)
  const { error } = await supabase.from('quotations').update({ is_recommended: true }).eq('id', quotationId)
  if (error) throw new Error(`Failed to set recommended: ${error.message}`)
}

// ─── Submit quotations for review ─────────────────────────────────────────────

export async function submitQuotationsForReview(prId: string, executorId: string, quotationCount: number): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(executorId), getPR(prId)])

  const { error } = await supabase.from('purchase_requests').update({ status: 'requester_review' }).eq('id', prId)
  if (error) throw new Error(`Failed to submit quotations: ${error.message}`)

  await addHistory(prId, 'Quotations Submitted for Requester Review', executorId, actorName,
    `${quotationCount} quotation${quotationCount !== 1 ? 's' : ''} added`)

  await notify(pr.requester_id, prId, pr.pr_number,
    `${quotationCount} quotations are ready for your review on request ${pr.pr_number} — "${pr.title}". Please select the best option.`)
}

// ─── Select quotation ──────────────────────────────────────────────────────────

export async function selectQuotation(prId: string, requesterId: string, quotationId: string, reason: string): Promise<void> {
  const [actorName, pr] = await Promise.all([getActorName(requesterId), getPR(prId)])

  const { data: quot } = await supabase.from('quotations').select('vendor_name, total_amount').eq('id', quotationId).single()
  const q = quot as Record<string, string | number> | null
  const vendorName = q?.vendor_name ?? 'Unknown'
  const totalAmt   = q?.total_amount ?? 0

  const { error } = await supabase.from('purchase_requests').update({
    status: 'pending_manager_2',
    selected_quotation_id: quotationId,
    selection_reason: reason,
  }).eq('id', prId)
  if (error) throw new Error(`Failed to select quotation: ${error.message}`)

  await addHistory(prId, 'Quotation Selected by Requester', requesterId, actorName,
    `Selected: ${vendorName} — AED ${Number(totalAmt).toLocaleString()}. Reason: ${reason}`)

  await notify(pr.manager_id, prId, pr.pr_number,
    `Quotation selected for ${pr.pr_number} — "${pr.title}". Second approval required to authorise the purchase order.`)
}

// ─── Fetch quotations ──────────────────────────────────────────────────────────

export async function fetchQuotations(prId: string) {
  const { data, error } = await supabase.from('quotations').select('*').eq('pr_id', prId).order('created_at')
  if (error) throw error
  return data ?? []
}

export async function fetchQuotationQueue() {
  const { data, error } = await supabase
    .from('purchase_requests').select('*').eq('status', 'quotation_sourcing').order('created_at', { ascending: true })
  if (error) throw error
  return data ?? []
}
