import { useState, useEffect, useCallback } from 'react'
import {
  addQuotation, deleteQuotation, setRecommendedQuotation,
  submitQuotationsForReview, selectQuotation, fetchQuotationQueue,
} from '@/lib/quotationApi'
import { fetchPurchaseRequests } from '@/lib/api'
import { useAuthStore } from './useAuth'
import type { QuotationFormData, PurchaseRequest } from '@/types'
import toast from 'react-hot-toast'

const MIN_QUOTATIONS = 3
const MAX_QUOTATIONS = 5

// ─── Quotation actions (used on detail page by Purchase Executive) ────────────
export function useQuotationActions(
  prId: string,
  currentQuotationCount: number,
  onSuccess?: () => void
) {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)

  const run = async (fn: () => Promise<void>, msg: string) => {
    setIsLoading(true)
    try {
      await fn()
      toast.success(msg)
      onSuccess?.()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setIsLoading(false)
    }
  }

  const doAddQuotation = (form: QuotationFormData) => {
    if (currentQuotationCount >= MAX_QUOTATIONS) {
      toast.error(`Maximum ${MAX_QUOTATIONS} quotations allowed`)
      return Promise.resolve()
    }
    return run(
      async () => { await addQuotation(prId, user!.id, form) },
      'Quotation added successfully'
    )
  }

  const doDeleteQuotation = (quotationId: string) =>
    run(
      () => deleteQuotation(quotationId),
      'Quotation removed'
    )

  const doSetRecommended = (quotationId: string) =>
    run(
      () => setRecommendedQuotation(prId, quotationId),
      'Recommended vendor updated'
    )

  const doSubmitForReview = () => {
    if (currentQuotationCount < MIN_QUOTATIONS) {
      toast.error(`At least ${MIN_QUOTATIONS} quotations required before sending for review`)
      return Promise.resolve()
    }
    return run(
      () => submitQuotationsForReview(prId, user!.id, currentQuotationCount),
      `${currentQuotationCount} quotations sent to requester for review`
    )
  }

  return {
    isLoading,
    doAddQuotation,
    doDeleteQuotation,
    doSetRecommended,
    doSubmitForReview,
    canSubmit: currentQuotationCount >= MIN_QUOTATIONS,
    canAddMore: currentQuotationCount < MAX_QUOTATIONS,
    minQuotations: MIN_QUOTATIONS,
    maxQuotations: MAX_QUOTATIONS,
  }
}

// ─── Requester quotation selection ────────────────────────────────────────────
export function useQuotationSelection(prId: string, onSuccess?: () => void) {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)

  const doSelect = async (quotationId: string, reason: string) => {
    if (!user) return
    if (!reason.trim()) { toast.error('Please provide a reason for your selection'); return }
    setIsLoading(true)
    try {
      await selectQuotation(prId, user.id, quotationId, reason)
      toast.success('Quotation confirmed — request sent for second approval')
      onSuccess?.()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to submit selection')
    } finally {
      setIsLoading(false)
    }
  }

  return { doSelect, isLoading }
}

// ─── Purchase Executive queue ─────────────────────────────────────────────────
export function useQuotationQueue() {
  const [queue, setQueue] = useState<PurchaseRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const allPRs = await fetchPurchaseRequests()
      setQueue(allPRs.filter(pr => pr.status === 'quotation_sourcing'))
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load queue')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { queue, isLoading, error, refetch: fetch }
}
