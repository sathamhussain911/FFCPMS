import { useState, useEffect, useCallback } from 'react'
import {
  confirmOrderPlaced, markDelivery, acknowledgeReceipt,
  fetchOrdersQueue, fetchDeliveriesQueue,
  type DeliveryStatusType,
} from '@/lib/ordersApi'
import { fetchPurchaseRequests } from '@/lib/api'
import { useAuthStore } from './useAuth'
import type { PurchaseRequest } from '@/types'
import toast from 'react-hot-toast'

// ─── Order actions ────────────────────────────────────────────────────────────
export function useOrderActions(prId: string, onSuccess?: () => void) {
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

  const doConfirmOrder = (supplierRef: string, notes: string) =>
    run(
      () => confirmOrderPlaced(prId, user!.id, supplierRef, notes),
      'Order confirmed with supplier. Requester notified.'
    )

  const doMarkDelivery = (
    deliveryStatus: DeliveryStatusType,
    deliveryNoteRef: string,
    deliveryDate: string,
    discrepancy: string,
    partialDetails: string,
    newEta: string
  ) =>
    run(
      () => markDelivery({
        prId, deptUserId: user!.id,
        deliveryStatus, deliveryNoteRef, deliveryDate,
        discrepancy, partialDetails, newEta,
      }),
      deliveryStatus === 'full'    ? 'Full delivery marked. Requester notified to acknowledge.' :
      deliveryStatus === 'partial' ? 'Partial delivery recorded.' :
      'Delivery delay recorded.'
    )

  const doAcknowledge = (ackStatus: 'ok' | 'issue', ackNote: string) =>
    run(
      () => acknowledgeReceipt(prId, user!.id, ackStatus, ackNote),
      ackStatus === 'ok'
        ? 'Receipt acknowledged. Request is now completed!'
        : 'Delivery issue reported. Purchase Department has been notified.'
    )

  return { isLoading, doConfirmOrder, doMarkDelivery, doAcknowledge }
}

// ─── Orders queue (Purchase Dept) ─────────────────────────────────────────────
export function useOrdersQueue() {
  const [queue, setQueue] = useState<PurchaseRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const allPRs = await fetchPurchaseRequests()
      setQueue(allPRs.filter(pr => pr.status === 'order_placed'))
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load orders queue')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])
  return { queue, isLoading, error, refetch: fetch }
}

// ─── Deliveries queue (Purchase Dept) ─────────────────────────────────────────
export function useDeliveriesQueue() {
  const [deliveries, setDeliveries] = useState<PurchaseRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const allPRs = await fetchPurchaseRequests()
      setDeliveries(allPRs.filter(pr =>
        pr.status === 'pending_ack' || pr.status === 'delivery_issue'
      ))
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load deliveries')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])
  return { deliveries, isLoading, error, refetch: fetch }
}

// ─── Requester pending acknowledgements ───────────────────────────────────────
export function usePendingAcknowledgements() {
  const { user } = useAuthStore()
  const [pending, setPending] = useState<PurchaseRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!user) return
    setIsLoading(true)
    try {
      const allPRs = await fetchPurchaseRequests()
      setPending(allPRs.filter(pr =>
        pr.requester_id === user.id && pr.status === 'pending_ack'
      ))
    } catch {
      // silent
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => { fetch() }, [fetch])
  return { pending, isLoading, refetch: fetch }
}
