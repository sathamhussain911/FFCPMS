import { Link, useNavigate } from 'react-router-dom'
import {
  FileText, Clock, Layers, CheckCircle2, TrendingUp,
  Plus, Eye, AlertTriangle, ShoppingCart, Package, Truck,
  ClipboardList, ArrowRight, DollarSign,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts'
import { useDashboardStats, usePurchaseRequests } from '@/hooks/usePurchaseRequests'
import { useAuthStore } from '@/hooks/useAuth'
import { StatusBadge, PriorityBadge, PageLoader, Button, EmptyState } from '@/components/ui'
import { formatAED, formatDate, STATUS_CONFIG } from '@/lib/utils'
import type { PurchaseRequest } from '@/types'

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({
  label, value, icon, color, sub,
}: { label: string; value: string | number; icon: React.ReactNode; color: string; sub?: string }) {
  return (
    <div className="stat-card gap-4">
      <div className="flex-1">
        <p className="text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1">{label}</p>
        <p className="font-display text-3xl font-bold text-brand-dark leading-none">{value}</p>
        {sub && <p className="text-xs text-brand-muted mt-1.5">{sub}</p>}
      </div>
      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${color}18`, color }}>
        {icon}
      </div>
    </div>
  )
}

// ─── Action queue table ───────────────────────────────────────────────────────
function ActionQueue({
  items, title, icon, emptyText, role,
}: { items: PurchaseRequest[]; title: string; icon: React.ReactNode; emptyText: string; role: string }) {
  return (
    <div className="card">
      <div className="card-header">
        <div className="flex items-center gap-2.5">
          <div className="text-brand-logo">{icon}</div>
          <h3 className="font-semibold text-brand-dark text-sm">{title}</h3>
          {items.length > 0 && (
            <span className="badge bg-accent-orange/10 text-accent-dark ml-1">{items.length}</span>
          )}
        </div>
        <Link to="/requests" className="text-xs text-brand-logo font-semibold hover:underline flex items-center gap-1">
          View all <ArrowRight size={12} />
        </Link>
      </div>
      {items.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <CheckCircle2 size={28} className="text-brand-logo/30 mx-auto mb-2" />
          <p className="text-sm text-brand-muted">{emptyText}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>PR #</th>
                <th>Title</th>
                <th>Dept</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Est. Value</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 8).map(r => (
                <tr key={r.id}>
                  <td className="font-mono text-xs text-brand-muted">{r.pr_number}</td>
                  <td className="font-semibold text-brand-dark max-w-[180px] truncate">{r.title}</td>
                  <td className="text-brand-muted text-xs">{r.department}</td>
                  <td><PriorityBadge priority={r.priority} /></td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="font-semibold text-brand-dark">{formatAED(r.total_estimated)}</td>
                  <td className="text-brand-muted text-xs">{formatDate(r.created_at)}</td>
                  <td>
                    <Link to={`/requests/${r.id}`}>
                      <Button variant="outline" size="sm" leftIcon={<Eye size={12} />}>View</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export function DashboardPage() {
  const { user } = useAuthStore()
  const { stats, isLoading: statsLoading } = useDashboardStats()
  const { requests, isLoading: reqLoading } = usePurchaseRequests()
  const navigate = useNavigate()

  if (statsLoading || reqLoading) return <PageLoader message="Loading dashboard..." />

  // Role-based queue filter
  const getActionQueue = () => {
    if (!user) return []
    switch (user.role) {
      case 'line_manager':
        return requests.filter(r =>
          r.manager_id === user.id &&
          (r.status === 'pending_manager_1' || r.status === 'pending_manager_2')
        )
      case 'purchase_executive':
        return requests.filter(r => r.status === 'quotation_sourcing')
      case 'purchase_department':
        return requests.filter(r => r.status === 'order_placed' || r.status === 'pending_ack')
      case 'requester':
        return requests.filter(r =>
          r.requester_id === user.id &&
          (r.status === 'draft' || r.status === 'requester_review' || r.status === 'pending_ack')
        )
      default:
        return requests.filter(r =>
          ['pending_manager_1', 'pending_manager_2', 'quotation_sourcing'].includes(r.status)
        )
    }
  }

  const queueConfig: Record<string, { title: string; icon: React.ReactNode; empty: string }> = {
    requester:           { title: 'My Pending Actions',   icon: <ClipboardList size={18} />, empty: 'No pending actions — great work!' },
    line_manager:        { title: 'Awaiting My Approval', icon: <ClipboardList size={18} />, empty: 'No requests awaiting your approval' },
    purchase_executive:  { title: 'Quotations Queue',      icon: <Package size={18} />,        empty: 'No requests awaiting quotations' },
    purchase_department: { title: 'Orders & Deliveries',   icon: <Truck size={18} />,          empty: 'No active orders at this time' },
    admin:               { title: 'Requests Needing Attention', icon: <AlertTriangle size={18} />, empty: 'All requests are on track' },
  }

  const roleConfig = queueConfig[user?.role ?? 'requester']
  const actionQueue = getActionQueue()

  // Chart colours for status pie
  const STATUS_COLORS = [
    '#5BA829', '#F5A02A', '#2563eb', '#7c3aed', '#92400e',
    '#065f46', '#c2410c', '#14532d', '#dc2626', '#dc2626',
  ]

  const pieData = (stats?.by_status ?? []).map((s, i) => ({
    name: STATUS_CONFIG[s.status as keyof typeof STATUS_CONFIG]?.label ?? s.status,
    value: s.count,
    fill: STATUS_COLORS[i % STATUS_COLORS.length],
  }))

  const monthlyData = (stats?.monthly_trend ?? []).map(m => ({
    month: new Date(m.month + '-01').toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
    Requests: m.count,
    'Value (AED)': Math.round(m.total),
  }))

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-start justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, {user?.full_name?.split(' ')[0]} — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        {user?.role === 'requester' && (
          <Button onClick={() => navigate('/requests/new')} leftIcon={<Plus size={16} />}>
            New Request
          </Button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Requests"
          value={stats?.total ?? 0}
          icon={<FileText size={20} />}
          color="#2563eb"
          sub="All time"
        />
        <StatCard
          label="Pending Action"
          value={stats?.pending_action ?? 0}
          icon={<Clock size={20} />}
          color="#F5A02A"
          sub="Needs attention"
        />
        <StatCard
          label="Open PRs"
          value={stats?.open_prs ?? 0}
          icon={<Layers size={20} />}
          color="#5BA829"
          sub="In progress"
        />
        <StatCard
          label="Completed (Month)"
          value={stats?.completed_this_month ?? 0}
          icon={<CheckCircle2 size={20} />}
          color="#065f46"
          sub={formatAED(stats?.total_spend_aed ?? 0) + ' total spend'}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly trend */}
        <div className="card lg:col-span-2">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-brand-logo" />
              <h3 className="font-semibold text-brand-dark text-sm">Monthly Request Trend</h3>
            </div>
          </div>
          <div className="card-body">
            {monthlyData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-brand-muted text-sm">
                No data yet — submit your first request to see trends
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlyData} margin={{ left: -10, right: 10 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #d4e8c2', fontFamily: 'DM Sans' }}
                    formatter={(v: number, name: string) =>
                      name === 'Value (AED)' ? [formatAED(v), name] : [v, name]
                    }
                  />
                  <Bar dataKey="Requests" fill="#5BA829" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Status pie */}
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <ShoppingCart size={16} className="text-brand-logo" />
              <h3 className="font-semibold text-brand-dark text-sm">By Status</h3>
            </div>
          </div>
          <div className="card-body">
            {pieData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-brand-muted text-sm text-center">
                No requests yet
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                      dataKey="value" paddingAngle={2}>
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, fontFamily: 'DM Sans' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 mt-2">
                  {pieData.slice(0, 5).map((d, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.fill }} />
                        <span className="text-brand-muted truncate max-w-[110px]">{d.name}</span>
                      </div>
                      <span className="font-bold text-brand-dark">{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Department spend */}
      {(stats?.by_department?.length ?? 0) > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="flex items-center gap-2">
              <DollarSign size={16} className="text-brand-logo" />
              <h3 className="font-semibold text-brand-dark text-sm">Spend by Department</h3>
            </div>
          </div>
          <div className="card-body">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={stats!.by_department} layout="vertical" margin={{ left: 60, right: 20 }}>
                <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="department" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={60} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, fontFamily: 'DM Sans' }}
                  formatter={(v: number) => [formatAED(v), 'Est. Value']} />
                <Bar dataKey="total" fill="#EDF7E0" stroke="#5BA829" strokeWidth={1} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Action queue */}
      <ActionQueue
        items={actionQueue}
        title={roleConfig.title}
        icon={roleConfig.icon}
        emptyText={roleConfig.empty}
        role={user?.role ?? ''}
      />

      {/* Recent activity */}
      <div className="card">
        <div className="card-header">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-brand-logo" />
            <h3 className="font-semibold text-brand-dark text-sm">Recent Activity</h3>
          </div>
          <Link to="/requests" className="text-xs text-brand-logo font-semibold hover:underline flex items-center gap-1">
            All requests <ArrowRight size={12} />
          </Link>
        </div>
        {requests.length === 0 ? (
          <EmptyState
            icon={<FileText size={36} />}
            title="No requests yet"
            description="Create your first purchase request to get started."
            action={user?.role === 'requester' ? (
              <Link to="/requests/new"><Button leftIcon={<Plus size={15} />}>New Request</Button></Link>
            ) : undefined}
          />
        ) : (
          <div className="divide-y divide-brand-border/50">
            {requests.slice(0, 5).map(r => (
              <div key={r.id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-brand-bg/60 transition-colors">
                <div className="w-8 h-8 bg-brand-light rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileText size={15} className="text-brand-logo" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-brand-dark truncate">{r.title}</p>
                  <p className="text-xs text-brand-muted">{r.pr_number} · {r.department} · {formatDate(r.created_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <PriorityBadge priority={r.priority} />
                  <StatusBadge status={r.status} />
                  <Link to={`/requests/${r.id}`} className="text-brand-muted hover:text-brand-logo transition-colors">
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
