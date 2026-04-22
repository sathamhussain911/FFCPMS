import { supabase } from '@/lib/supabase'
import type { PRStatus } from '@/types'

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface ReportSummary {
  total_requests: number
  total_completed: number
  total_rejected: number
  total_in_progress: number
  total_spend_aed: number
  avg_cycle_days: number
  completion_rate: number
  on_time_rate: number
}

export interface SpendByDept {
  department: string
  total: number
  count: number
  avg: number
}

export interface SpendByVendor {
  vendor_name: string
  total: number
  count: number
  avg_lead_time_days: number
}

export interface MonthlyTrend {
  month: string
  label: string
  submitted: number
  completed: number
  rejected: number
  total_value: number
}

export interface StatusBreakdown {
  status: PRStatus
  count: number
  total_value: number
}

export interface PriorityBreakdown {
  priority: string
  count: number
  total_value: number
}

export interface CycleTimeData {
  pr_number: string
  title: string
  department: string
  submitted_at: string
  completed_at: string
  cycle_days: number
  total_value: number
}

export interface TopVendor {
  vendor_name: string
  order_count: number
  total_value: number
  recommended_count: number
  selected_count: number
}

// ─── Main report fetch ─────────────────────────────────────────────────────────

export async function fetchReportData(dateFrom: string, dateTo: string) {
  // Fetch all PRs in range
  const { data: prs, error: prErr } = await supabase
    .from('purchase_requests')
    .select('*')
    .gte('created_at', dateFrom)
    .lte('created_at', dateTo + 'T23:59:59Z')
    .order('created_at')

  if (prErr) throw prErr
  const rows = (prs ?? []) as Array<Record<string, unknown>>

  // Fetch all quotations for selected PRs
  const prIds = rows.map(r => r.id as string)
  let quotRows: Array<Record<string, unknown>> = []
  if (prIds.length > 0) {
    const { data: quots } = await supabase
      .from('quotations')
      .select('*')
      .in('pr_id', prIds)
    quotRows = (quots ?? []) as Array<Record<string, unknown>>
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  const completed  = rows.filter(r => r.status === 'completed')
  const rejected   = rows.filter(r => r.status === 'rejected')
  const inProgress = rows.filter(r => !['completed', 'rejected'].includes(r.status as string))

  const totalSpend = completed.reduce((s, r) => {
    // Use selected quotation total if available
    const selQ = quotRows.find(q => q.id === r.selected_quotation_id)
    return s + ((selQ?.total_amount ?? r.total_estimated) as number)
  }, 0)

  // Cycle time: created_at → ack_date for completed
  const cycleTimes = completed
    .filter(r => r.ack_date)
    .map(r => {
      const start = new Date(r.created_at as string).getTime()
      const end   = new Date(r.ack_date as string).getTime()
      return (end - start) / (1000 * 60 * 60 * 24)
    })
  const avgCycleDays = cycleTimes.length > 0
    ? Math.round(cycleTimes.reduce((a, b) => a + b, 0) / cycleTimes.length)
    : 0

  const onTimeCount = completed.filter(r => {
    if (!r.required_by || !r.ack_date) return false
    return new Date(r.ack_date as string) <= new Date(r.required_by as string)
  }).length
  const onTimeRate = completed.length > 0 ? Math.round((onTimeCount / completed.length) * 100) : 0
  const completionRate = rows.length > 0 ? Math.round((completed.length / rows.length) * 100) : 0

  const summary: ReportSummary = {
    total_requests: rows.length,
    total_completed: completed.length,
    total_rejected: rejected.length,
    total_in_progress: inProgress.length,
    total_spend_aed: totalSpend,
    avg_cycle_days: avgCycleDays,
    completion_rate: completionRate,
    on_time_rate: onTimeRate,
  }

  // ── Spend by department ────────────────────────────────────────────────────
  const deptMap: Record<string, { total: number; count: number }> = {}
  completed.forEach(r => {
    const dept = r.department as string
    const selQ = quotRows.find(q => q.id === r.selected_quotation_id)
    const val  = (selQ?.total_amount ?? r.total_estimated) as number
    if (!deptMap[dept]) deptMap[dept] = { total: 0, count: 0 }
    deptMap[dept].total += val
    deptMap[dept].count++
  })
  const spendByDept: SpendByDept[] = Object.entries(deptMap)
    .map(([department, v]) => ({ department, ...v, avg: Math.round(v.total / v.count) }))
    .sort((a, b) => b.total - a.total)

  // ── Monthly trend (last 12 months) ────────────────────────────────────────
  const monthMap: Record<string, { submitted: number; completed: number; rejected: number; total_value: number }> = {}
  rows.forEach(r => {
    const month = (r.created_at as string).slice(0, 7)
    if (!monthMap[month]) monthMap[month] = { submitted: 0, completed: 0, rejected: 0, total_value: 0 }
    monthMap[month].submitted++
    if (r.status === 'completed') {
      monthMap[month].completed++
      const selQ = quotRows.find(q => q.id === r.selected_quotation_id)
      monthMap[month].total_value += (selQ?.total_amount ?? r.total_estimated) as number
    }
    if (r.status === 'rejected') monthMap[month].rejected++
  })
  const monthlyTrend: MonthlyTrend[] = Object.entries(monthMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      label: new Date(month + '-01').toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
      ...v,
    }))

  // ── Status breakdown ──────────────────────────────────────────────────────
  const statusMap: Record<string, { count: number; total_value: number }> = {}
  rows.forEach(r => {
    const s = r.status as string
    if (!statusMap[s]) statusMap[s] = { count: 0, total_value: 0 }
    statusMap[s].count++
    statusMap[s].total_value += r.total_estimated as number
  })
  const statusBreakdown: StatusBreakdown[] = Object.entries(statusMap)
    .map(([status, v]) => ({ status: status as PRStatus, ...v }))
    .sort((a, b) => b.count - a.count)

  // ── Priority breakdown ────────────────────────────────────────────────────
  const priorityMap: Record<string, { count: number; total_value: number }> = {}
  rows.forEach(r => {
    const p = r.priority as string
    if (!priorityMap[p]) priorityMap[p] = { count: 0, total_value: 0 }
    priorityMap[p].count++
    priorityMap[p].total_value += r.total_estimated as number
  })
  const priorityBreakdown: PriorityBreakdown[] = Object.entries(priorityMap)
    .map(([priority, v]) => ({ priority, ...v }))
    .sort((a, b) => b.count - a.count)

  // ── Top vendors ────────────────────────────────────────────────────────────
  const vendorMap: Record<string, { order_count: number; total_value: number; recommended_count: number; selected_count: number }> = {}
  quotRows.forEach(q => {
    const vn = q.vendor_name as string
    if (!vendorMap[vn]) vendorMap[vn] = { order_count: 0, total_value: 0, recommended_count: 0, selected_count: 0 }
    vendorMap[vn].order_count++
    if (q.is_recommended) vendorMap[vn].recommended_count++
    // Check if this quotation was selected
    const pr = rows.find(r => r.selected_quotation_id === q.id)
    if (pr) {
      vendorMap[vn].selected_count++
      vendorMap[vn].total_value += q.total_amount as number
    }
  })
  const topVendors: TopVendor[] = Object.entries(vendorMap)
    .map(([vendor_name, v]) => ({ vendor_name, ...v }))
    .filter(v => v.selected_count > 0)
    .sort((a, b) => b.total_value - a.total_value)
    .slice(0, 10)

  // ── Cycle time detail ─────────────────────────────────────────────────────
  const cycleTimeData: CycleTimeData[] = completed
    .filter(r => r.ack_date)
    .map(r => {
      const selQ = quotRows.find(q => q.id === r.selected_quotation_id)
      const start = new Date(r.created_at as string).getTime()
      const end   = new Date(r.ack_date as string).getTime()
      return {
        pr_number:    r.pr_number as string,
        title:        r.title as string,
        department:   r.department as string,
        submitted_at: r.created_at as string,
        completed_at: r.ack_date as string,
        cycle_days:   Math.round((end - start) / (1000 * 60 * 60 * 24)),
        total_value:  (selQ?.total_amount ?? r.total_estimated) as number,
      }
    })
    .sort((a, b) => b.cycle_days - a.cycle_days)

  return {
    summary,
    spendByDept,
    monthlyTrend,
    statusBreakdown,
    priorityBreakdown,
    topVendors,
    cycleTimeData,
  }
}

export type ReportData = Awaited<ReturnType<typeof fetchReportData>>
