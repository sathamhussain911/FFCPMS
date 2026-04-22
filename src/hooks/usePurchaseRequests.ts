import { useState, useEffect, useCallback } from 'react'
import {
  fetchPurchaseRequests,
  fetchPurchaseRequest,
  createPurchaseRequest,
  updateDraftPR,
  fetchDashboardStats,
} from '@/lib/api'
import { useAuthStore } from './useAuth'
import type { PurchaseRequest, NewPRFormData } from '@/types'
import toast from 'react-hot-toast'

// ─── All PRs list ─────────────────────────────────────────────────────────────
export function usePurchaseRequests() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await fetchPurchaseRequests()
      setRequests(data)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to load requests'
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { requests, isLoading, error, refetch: fetch }
}

// ─── Single PR ────────────────────────────────────────────────────────────────
export function usePurchaseRequest(id: string | undefined) {
  const [request, setRequest] = useState<PurchaseRequest | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    if (!id) { setIsLoading(false); return }
    setIsLoading(true)
    setError(null)
    try {
      const data = await fetchPurchaseRequest(id)
      setRequest(data)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load request')
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => { fetch() }, [fetch])

  return { request, isLoading, error, refetch: fetch }
}

// ─── Create / Update PR ───────────────────────────────────────────────────────
export function useCreatePR() {
  const { user } = useAuthStore()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const create = async (
    formData: NewPRFormData,
    submitNow: boolean
  ): Promise<PurchaseRequest | null> => {
    if (!user) { toast.error('Not authenticated'); return null }
    if (!user.manager_id) {
      toast.error('No line manager assigned to your account. Contact your IT administrator.')
      return null
    }
    setIsSubmitting(true)
    try {
      const pr = await createPurchaseRequest(formData, user.id, user.manager_id, submitNow)
      toast.success(submitNow
        ? `Request ${pr.pr_number} submitted for approval`
        : `Draft ${pr.pr_number} saved`
      )
      return pr
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to create request')
      return null
    } finally {
      setIsSubmitting(false)
    }
  }

  return { create, isSubmitting }
}

export function useUpdatePR() {
  const { user } = useAuthStore()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const update = async (
    prId: string,
    formData: NewPRFormData,
    submitNow: boolean
  ): Promise<PurchaseRequest | null> => {
    if (!user) return null
    setIsSubmitting(true)
    try {
      const pr = await updateDraftPR(prId, formData, user.id, submitNow)
      toast.success(submitNow ? `Request ${pr.pr_number} submitted` : 'Draft saved')
      return pr
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update request')
      return null
    } finally {
      setIsSubmitting(false)
    }
  }

  return { update, isSubmitting }
}

// ─── Dashboard stats ──────────────────────────────────────────────────────────
export function useDashboardStats() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState<Awaited<ReturnType<typeof fetchDashboardStats>> | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    setIsLoading(true)
    fetchDashboardStats(user.id, user.role)
      .then(s => { setStats(s); setIsLoading(false) })
      .catch(() => setIsLoading(false))
  }, [user])

  return { stats, isLoading }
}
