import { useState, useEffect, useCallback } from 'react'
import {
  approveFirst, rejectFirst,
  approveSecond, rejectSecond,
  cancelRequest, fetchApprovalQueue,
} from '@/lib/approvalApi'
import { useAuthStore } from './useAuth'
import toast from 'react-hot-toast'
import type { PurchaseRequest } from '@/types'
import { fetchPurchaseRequests } from '@/lib/api'

// ─── Approval actions hook ────────────────────────────────────────────────────
export function useApprovalActions(prId: string, onSuccess?: () => void) {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)

  const run = async (fn: () => Promise<void>, successMsg: string) => {
    setIsLoading(true)
    try {
      await fn()
      toast.success(successMsg)
      onSuccess?.()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Action failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const doApproveFirst = (comment: string) =>
    run(
      () => approveFirst(prId, user!.id, comment),
      'Request approved and sent to Purchase Executive for quotations'
    )

  const doRejectFirst = (reason: string) =>
    run(
      () => rejectFirst(prId, user!.id, reason),
      'Request rejected. Requester has been notified.'
    )

  const doApproveSecond = (comment: string) =>
    run(
      () => approveSecond(prId, user!.id, comment),
      'Second approval granted. Purchase order raised and Purchase Department notified.'
    )

  const doRejectSecond = (reason: string) =>
    run(
      () => rejectSecond(prId, user!.id, reason),
      'Returned to requester for re-evaluation.'
    )

  const doCancel = (reason: string) =>
    run(
      () => cancelRequest(prId, user!.id, reason),
      'Request cancelled.'
    )

  return {
    isLoading,
    doApproveFirst,
    doRejectFirst,
    doApproveSecond,
    doRejectSecond,
    doCancel,
  }
}

// ─── Approval queue hook (manager's pending list) ─────────────────────────────
export function useApprovalQueue() {
  const { user } = useAuthStore()
  const [queue, setQueue] = useState<PurchaseRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!user) return
    setIsLoading(true)
    setError(null)
    try {
      // Fetch raw rows then enrich with items/users
      const rawRows = await fetchApprovalQueue(user.id)
      // For the queue page we only need summary data — fetch full list and filter
      const allPRs = await fetchPurchaseRequests()
      const queuePRs = allPRs.filter(pr =>
        pr.manager_id === user.id &&
        (pr.status === 'pending_manager_1' || pr.status === 'pending_manager_2')
      )
      setQueue(queuePRs)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load approval queue')
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => { fetch() }, [fetch])

  return { queue, isLoading, error, refetch: fetch }
}
