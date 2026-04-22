import { useState, useEffect, useCallback } from 'react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid, Legend,
  AreaChart, Area,
} from 'recharts'
import {
  BarChart2, TrendingUp, DollarSign, Clock, CheckCircle2,
  XCircle, RefreshCw, Download, Filter, Star, Layers,
  TrendingDown, Award, AlertTriangle,
} from 'lucide-react'
import { fetchReportData, type ReportData } from '@/lib/reportsApi'
import { useAuthStore } from '@/hooks/useAuth'
import { PageLoader, Alert } from '@/components/ui'
import { formatAED, formatDate, STATUS_CONFIG } from '@/lib/utils'
import { cn } from '@/lib/utils'

// ─── Colour palette ────────────────────────────────────────────────────────────
const COLORS = ['#5BA829', '#F5A02A', '#2563eb', '#7c3aed', '#0891b2', '#dc2626', '#d97706', '#059669']
const STATUS_COLORS: Record<string, string> = {
  completed: '#5BA829', rejected: '#dc2626', order_placed: '#0891b2',
  pending_manager_1: '#d97706', quotation_sourcing: '#2563eb',
  requester_review: '#7c3aed', pending_manager_2: '#d97706',
  pending_ack: '#F5A02A', draft: '#6b7280', delivery_issue: '#dc2626',
}

// ─── KPI Card ──────────────────────────────────────────────────────────────────
function KPICard({
  label, value, sub, icon, color, trend,
}: {
  label: string
  value: string | number
  sub?: string
  icon: React.ReactNode
  color: string
  trend?: { value: string; positive: boolean }
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}18`, color }}>
          {icon}
        </div>
        {trend && (
          <span className={cn(
            'text-xs font-bold px-2 py-0.5 rounded-full',
            trend.positive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
          )}>
            {trend.positive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>
      <p className="font-display text-3xl font-bold text-brand-dark leading-none">{value}</p>
      <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mt-1.5">{label}</p>
      {sub && <p className="text-xs text-brand-muted mt-1">{sub}</p>}
    </div>
  )
}

// ─── Section wrapper ───────────────────────────────────────────────────────────
function Section({ title, icon, children, className }: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('card', className)}>
      <div className="card-header">
        <div className="flex items-center gap-2">
          <span className="text-brand-logo">{icon}</span>
          <h3 className="font-semibold text-brand-dark text-sm">{title}</h3>
        </div>
      </div>
      <div className="card-body">{children}</div>
    </div>
  )
}

// ─── Custom tooltip ────────────────────────────────────────────────────────────
const ChartTooltip = ({ active, payload, label }: Record<string, unknown>) => {
  if (!active || !(payload as unknown[])?.length) return null
  return (
    <div className="bg-white border border-brand-border rounded-xl shadow-card p-3 text-xs">
      <p className="font-bold text-brand-dark mb-1.5">{label as string}</p>
      {(payload as Array<Record<string, unknown>>).map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color as string }} />
          <span className="text-brand-muted">{p.name as string}:</span>
          <span className="font-bold text-brand-dark">
            {String(p.name).toLowerCase().includes('value') || String(p.name).toLowerCase().includes('aed')
              ? formatAED(p.value as number)
              : p.value as string
            }
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── Date range presets ────────────────────────────────────────────────────────
const PRESETS = [
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 3 months', days: 90 },
  { label: 'Last 6 months', days: 180 },
  { label: 'This year', days: 365 },
  { label: 'All time', days: 3650 },
]

function getDateRange(days: number) {
  const to   = new Date()
  const from = new Date()
  from.setDate(from.getDate() - days)
  return {
    from: from.toISOString().split('T')[0],
    to:   to.toISOString().split('T')[0],
  }
}

// ─── Main Reports Page ─────────────────────────────────────────────────────────
export function ReportsPage() {
  const { user } = useAuthStore()
  const [data,       setData]       = useState<ReportData | null>(null)
  const [isLoading,  setIsLoading]  = useState(true)
  const [error,      setError]      = useState<string | null>(null)
  const [preset,     setPreset]     = useState(2)   // default: last 6 months
  const [activeTab,  setActiveTab]  = useState<'overview' | 'spend' | 'vendors' | 'cycle'>('overview')

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    const { from, to } = getDateRange(PRESETS[preset].days)
    try {
      const result = await fetchReportData(from, to)
      setData(result)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load reports')
    } finally {
      setIsLoading(false)
    }
  }, [preset])

  useEffect(() => { load() }, [load])

  if (!['admin', 'line_manager', 'purchase_department', 'purchase_executive'].includes(user?.role ?? '')) {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="Access Denied">Reports are available to managers and above.</Alert>
      </div>
    )
  }

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'spend',    label: 'Spend Analysis' },
    { key: 'vendors',  label: 'Vendors' },
    { key: 'cycle',    label: 'Cycle Times' },
  ] as const

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="page-header mb-0">
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Procurement performance insights for Fresh Fruits Company</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Date range presets */}
          <div className="flex items-center gap-1 bg-white border border-brand-border rounded-xl p-1">
            {PRESETS.map((p, i) => (
              <button
                key={i}
                onClick={() => setPreset(i)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all',
                  preset === i
                    ? 'bg-brand-logo text-white'
                    : 'text-brand-muted hover:text-brand-dark hover:bg-brand-light'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            onClick={load}
            disabled={isLoading}
            className="btn btn-outline p-2.5"
          >
            <RefreshCw size={15} className={cn(isLoading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {error && <Alert type="danger" title="Error loading reports">{error}</Alert>}

      {isLoading ? (
        <PageLoader message="Crunching the numbers..." />
      ) : data ? (
        <div className="space-y-6">
          {/* ── KPI Row ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard label="Total Requests"    value={data.summary.total_requests}          icon={<Layers size={20} />}      color="#2563eb" />
            <KPICard label="Completed"         value={data.summary.total_completed}         icon={<CheckCircle2 size={20} />} color="#5BA829"
              trend={{ value: `${data.summary.completion_rate}% rate`, positive: data.summary.completion_rate >= 70 }} />
            <KPICard label="Total Spend (AED)" value={formatAED(data.summary.total_spend_aed)} icon={<DollarSign size={20} />}  color="#065f46" />
            <KPICard label="Avg Cycle Time"    value={`${data.summary.avg_cycle_days}d`}    icon={<Clock size={20} />}       color="#F5A02A"
              sub="From submission to completion" />
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard label="Rejected"           value={data.summary.total_rejected}          icon={<XCircle size={20} />}     color="#dc2626" />
            <KPICard label="In Progress"        value={data.summary.total_in_progress}       icon={<TrendingUp size={20} />}  color="#7c3aed" />
            <KPICard label="On-Time Rate"        value={`${data.summary.on_time_rate}%`}      icon={<Award size={20} />}       color="#0891b2"
              sub="Delivered before required date" />
            <KPICard label="Active Vendors"     value={data.topVendors.length}               icon={<Star size={20} />}        color="#d97706" />
          </div>

          {/* ── Tab navigation ── */}
          <div className="flex gap-1 bg-white border border-brand-border rounded-xl p-1 w-fit">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-semibold transition-all',
                  activeTab === tab.key
                    ? 'bg-brand-logo text-white shadow-sm'
                    : 'text-brand-muted hover:text-brand-dark'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── OVERVIEW TAB ── */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Monthly trend */}
              <Section title="Monthly Submission & Completion Trend" icon={<TrendingUp size={16} />}>
                {data.monthlyTrend.length === 0 ? (
                  <p className="text-sm text-brand-muted text-center py-8">No data in selected period</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={data.monthlyTrend}>
                      <defs>
                        <linearGradient id="gradSubmitted" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#5BA829" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#5BA829" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#2563eb" stopOpacity={0.15} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e8f4dc" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip />} />
                      <Legend iconType="circle" iconSize={8} />
                      <Area type="monotone" dataKey="submitted"  name="Submitted"  stroke="#5BA829" strokeWidth={2} fill="url(#gradSubmitted)" />
                      <Area type="monotone" dataKey="completed"  name="Completed"  stroke="#2563eb" strokeWidth={2} fill="url(#gradCompleted)" />
                      <Area type="monotone" dataKey="rejected"   name="Rejected"   stroke="#dc2626" strokeWidth={1.5} fill="none" strokeDasharray="4 2" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </Section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Status breakdown */}
                <Section title="Requests by Status" icon={<BarChart2 size={16} />}>
                  {data.statusBreakdown.length === 0 ? (
                    <p className="text-sm text-brand-muted text-center py-8">No data</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={data.statusBreakdown} layout="vertical" margin={{ left: 0, right: 20 }}>
                        <XAxis type="number" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="status"
                          tick={{ fontSize: 9 }}
                          tickFormatter={s => STATUS_CONFIG[s as keyof typeof STATUS_CONFIG]?.label?.slice(0, 18) ?? s}
                          width={130} axisLine={false} tickLine={false} />
                        <Tooltip
                          content={<ChartTooltip />}
                          formatter={(v: number) => [v, 'Requests']}
                        />
                        <Bar dataKey="count" name="Requests" radius={[0, 4, 4, 0]}>
                          {data.statusBreakdown.map((entry, i) => (
                            <Cell key={i} fill={STATUS_COLORS[entry.status] ?? COLORS[i % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </Section>

                {/* Priority breakdown */}
                <Section title="Requests by Priority" icon={<AlertTriangle size={16} />}>
                  {data.priorityBreakdown.length === 0 ? (
                    <p className="text-sm text-brand-muted text-center py-8">No data</p>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={180}>
                        <PieChart>
                          <Pie
                            data={data.priorityBreakdown}
                            cx="50%" cy="50%"
                            innerRadius={50} outerRadius={80}
                            dataKey="count"
                            nameKey="priority"
                            paddingAngle={2}
                            label={({ priority, count }) => `${priority}: ${count}`}
                            labelLine={false}
                          >
                            {data.priorityBreakdown.map((_, i) => (
                              <Cell key={i} fill={COLORS[i % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<ChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {data.priorityBreakdown.map((p, i) => (
                          <div key={p.priority} className="flex items-center gap-2 text-xs">
                            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                            <span className="text-brand-muted capitalize">{p.priority}</span>
                            <span className="font-bold text-brand-dark ml-auto">{p.count}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </Section>
              </div>
            </div>
          )}

          {/* ── SPEND TAB ── */}
          {activeTab === 'spend' && (
            <div className="space-y-5">
              {/* Monthly spend area chart */}
              <Section title="Monthly Procurement Spend (AED)" icon={<DollarSign size={16} />}>
                {data.monthlyTrend.length === 0 ? (
                  <p className="text-sm text-brand-muted text-center py-8">No completed orders in this period</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={data.monthlyTrend}>
                      <defs>
                        <linearGradient id="gradSpend" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%"  stopColor="#5BA829" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#5BA829" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e8f4dc" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip />} formatter={(v: number) => [formatAED(v), 'Spend (AED)']} />
                      <Area type="monotone" dataKey="total_value" name="Spend (AED)" stroke="#5BA829" strokeWidth={2.5} fill="url(#gradSpend)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </Section>

              {/* Spend by department */}
              <Section title="Spend by Department" icon={<BarChart2 size={16} />}>
                {data.spendByDept.length === 0 ? (
                  <p className="text-sm text-brand-muted text-center py-8">No completed orders in this period</p>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={Math.max(200, data.spendByDept.length * 42)}>
                      <BarChart data={data.spendByDept} layout="vertical" margin={{ left: 0, right: 60 }}>
                        <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="department" tick={{ fontSize: 10 }} width={160} axisLine={false} tickLine={false} />
                        <Tooltip content={<ChartTooltip />} formatter={(v: number) => [formatAED(v), 'Total Spend']} />
                        <Bar dataKey="total" name="Total Spend" fill="#5BA829" radius={[0, 4, 4, 0]}>
                          {data.spendByDept.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>

                    {/* Table */}
                    <div className="overflow-x-auto mt-4 border-t border-brand-border pt-4">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Department</th>
                            <th className="text-right">Orders</th>
                            <th className="text-right">Total Spend</th>
                            <th className="text-right">Avg per Order</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.spendByDept.map(d => (
                            <tr key={d.department}>
                              <td className="font-semibold text-brand-dark">{d.department}</td>
                              <td className="text-right text-brand-muted">{d.count}</td>
                              <td className="text-right font-bold text-brand-dark">{formatAED(d.total)}</td>
                              <td className="text-right text-brand-muted">{formatAED(d.avg)}</td>
                            </tr>
                          ))}
                          <tr className="border-t-2 border-brand-border">
                            <td className="font-bold text-brand-dark">Total</td>
                            <td className="text-right font-bold">{data.spendByDept.reduce((s, d) => s + d.count, 0)}</td>
                            <td className="text-right font-bold text-brand-green">{formatAED(data.spendByDept.reduce((s, d) => s + d.total, 0))}</td>
                            <td />
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </Section>
            </div>
          )}

          {/* ── VENDORS TAB ── */}
          {activeTab === 'vendors' && (
            <div className="space-y-5">
              <Section title="Top Vendors by Order Value" icon={<Star size={16} />}>
                {data.topVendors.length === 0 ? (
                  <p className="text-sm text-brand-muted text-center py-8">No vendor data in this period</p>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={data.topVendors.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e8f4dc" vertical={false} />
                        <XAxis dataKey="vendor_name" tick={{ fontSize: 10 }} tickFormatter={v => v.length > 14 ? v.slice(0, 14) + '…' : v} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                        <Tooltip content={<ChartTooltip />} formatter={(v: number) => [formatAED(v), 'Total Value']} />
                        <Bar dataKey="total_value" name="Total Value" radius={[4, 4, 0, 0]}>
                          {data.topVendors.slice(0, 8).map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>

                    <div className="overflow-x-auto mt-4 border-t border-brand-border pt-4">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Vendor</th>
                            <th className="text-right">Orders Won</th>
                            <th className="text-right">Quotes Submitted</th>
                            <th className="text-right">Recommended</th>
                            <th className="text-right">Total Value</th>
                            <th className="text-right">Win Rate</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.topVendors.map((v, i) => (
                            <tr key={v.vendor_name}>
                              <td>
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                                  <span className="font-semibold text-brand-dark">{v.vendor_name}</span>
                                </div>
                              </td>
                              <td className="text-right">{v.selected_count}</td>
                              <td className="text-right text-brand-muted">{v.order_count}</td>
                              <td className="text-right">
                                {v.recommended_count > 0 && (
                                  <span className="flex items-center justify-end gap-1 text-accent-orange">
                                    <Star size={12} fill="currentColor" />
                                    {v.recommended_count}
                                  </span>
                                )}
                              </td>
                              <td className="text-right font-bold text-brand-dark">{formatAED(v.total_value)}</td>
                              <td className="text-right">
                                <span className={cn(
                                  'badge text-xs',
                                  v.selected_count / v.order_count >= 0.5
                                    ? 'bg-green-100 text-green-700'
                                    : 'bg-brand-light text-brand-muted'
                                )}>
                                  {Math.round((v.selected_count / v.order_count) * 100)}%
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </Section>
            </div>
          )}

          {/* ── CYCLE TIMES TAB ── */}
          {activeTab === 'cycle' && (
            <div className="space-y-5">
              {/* Cycle time bar chart */}
              <Section title="Cycle Time by Request (days from submission to completion)" icon={<Clock size={16} />}>
                {data.cycleTimeData.length === 0 ? (
                  <p className="text-sm text-brand-muted text-center py-8">No completed requests in this period</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={data.cycleTimeData.slice(0, 20)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e8f4dc" vertical={false} />
                      <XAxis dataKey="pr_number" tick={{ fontSize: 9 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10 }} unit="d" axisLine={false} tickLine={false} />
                      <Tooltip
                        content={<ChartTooltip />}
                        formatter={(v: number, n: string) => [`${v} days`, n]}
                      />
                      <Bar dataKey="cycle_days" name="Cycle Days" radius={[4, 4, 0, 0]}>
                        {data.cycleTimeData.slice(0, 20).map((entry, i) => (
                          <Cell key={i} fill={entry.cycle_days > 14 ? '#dc2626' : entry.cycle_days > 7 ? '#F5A02A' : '#5BA829'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Section>

              {/* Cycle time table */}
              <Section title="Completed Requests — Cycle Time Detail" icon={<TrendingDown size={16} />}>
                {data.cycleTimeData.length === 0 ? (
                  <p className="text-sm text-brand-muted text-center py-8">No completed requests</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>PR #</th>
                          <th>Title</th>
                          <th>Dept</th>
                          <th>Submitted</th>
                          <th>Completed</th>
                          <th className="text-right">Cycle Days</th>
                          <th className="text-right">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.cycleTimeData.map(r => (
                          <tr key={r.pr_number}>
                            <td className="font-mono text-xs text-brand-muted">{r.pr_number}</td>
                            <td className="font-semibold text-brand-dark max-w-[200px] truncate">{r.title}</td>
                            <td className="text-brand-muted text-xs">{r.department}</td>
                            <td className="text-brand-muted text-xs">{formatDate(r.submitted_at)}</td>
                            <td className="text-brand-muted text-xs">{formatDate(r.completed_at)}</td>
                            <td className="text-right">
                              <span className={cn(
                                'badge font-bold',
                                r.cycle_days > 14 ? 'bg-red-100 text-red-700' :
                                r.cycle_days > 7  ? 'bg-amber-100 text-amber-700' :
                                                    'bg-green-100 text-green-700'
                              )}>
                                {r.cycle_days}d
                              </span>
                            </td>
                            <td className="text-right font-semibold text-brand-dark">{formatAED(r.total_value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Section>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
