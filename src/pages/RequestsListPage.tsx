import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus, Search, Filter, Eye, FileText, X,
  ChevronDown, ChevronUp, ArrowUpDown,
} from 'lucide-react'
import { usePurchaseRequests } from '@/hooks/usePurchaseRequests'
import { useAuthStore } from '@/hooks/useAuth'
import { StatusBadge, PriorityBadge, Button, PageLoader, EmptyState } from '@/components/ui'
import { formatAED, formatDate, STATUS_CONFIG, DEPARTMENTS } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { PRStatus, Priority } from '@/types'

type SortField = 'created_at' | 'title' | 'total_estimated' | 'required_by' | 'priority'
type SortDir   = 'asc' | 'desc'

const PRIORITY_ORDER: Record<Priority, number> = { urgent: 4, high: 3, medium: 2, low: 1 }

export function RequestsListPage() {
  const { user } = useAuthStore()
  const { requests, isLoading, error, refetch } = usePurchaseRequests()
  const navigate = useNavigate()

  // ── Filters ──────────────────────────────────────────────
  const [search,     setSearch]     = useState('')
  const [statusF,    setStatusF]    = useState<PRStatus | ''>('')
  const [priorityF,  setPriorityF]  = useState<Priority | ''>('')
  const [deptF,      setDeptF]      = useState('')
  const [myOnly,     setMyOnly]     = useState(false)
  const [showFilters,setShowFilters] = useState(false)
  const [sortField,  setSortField]  = useState<SortField>('created_at')
  const [sortDir,    setSortDir]    = useState<SortDir>('desc')

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortField(field); setSortDir('desc') }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown size={12} className="text-brand-muted/40 ml-1" />
    return sortDir === 'asc'
      ? <ChevronUp size={12} className="text-brand-logo ml-1" />
      : <ChevronDown size={12} className="text-brand-logo ml-1" />
  }

  // ── Derived list ──────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...requests]

    if (myOnly && user) {
      if (user.role === 'requester') list = list.filter(r => r.requester_id === user.id)
      else if (user.role === 'line_manager') list = list.filter(r => r.manager_id === user.id)
    }
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(r =>
        r.title.toLowerCase().includes(q) ||
        r.pr_number.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.justification.toLowerCase().includes(q) ||
        r.requester?.full_name?.toLowerCase().includes(q)
      )
    }
    if (statusF)   list = list.filter(r => r.status === statusF)
    if (priorityF) list = list.filter(r => r.priority === priorityF)
    if (deptF)     list = list.filter(r => r.department === deptF)

    list.sort((a, b) => {
      let aV: number | string = ''
      let bV: number | string = ''
      switch (sortField) {
        case 'created_at':
        case 'required_by':
          aV = a[sortField] ?? ''; bV = b[sortField] ?? ''; break
        case 'title':
          aV = a.title.toLowerCase(); bV = b.title.toLowerCase(); break
        case 'total_estimated':
          aV = a.total_estimated; bV = b.total_estimated; break
        case 'priority':
          aV = PRIORITY_ORDER[a.priority]; bV = PRIORITY_ORDER[b.priority]; break
      }
      if (aV < bV) return sortDir === 'asc' ? -1 : 1
      if (aV > bV) return sortDir === 'asc' ? 1 : -1
      return 0
    })

    return list
  }, [requests, search, statusF, priorityF, deptF, myOnly, sortField, sortDir, user])

  const activeFilterCount = [statusF, priorityF, deptF, myOnly ? 'my' : ''].filter(Boolean).length

  if (isLoading) return <PageLoader message="Loading requests..." />

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="page-header mb-0">
          <h1 className="page-title">Purchase Requests</h1>
          <p className="page-subtitle">
            {filtered.length} of {requests.length} request{requests.length !== 1 ? 's' : ''}
          </p>
        </div>
        {(user?.role === 'requester' || user?.role === 'admin') && (
          <Button onClick={() => navigate('/requests/new')} leftIcon={<Plus size={16} />}>
            New Request
          </Button>
        )}
      </div>

      {/* Search + Filter bar */}
      <div className="card mb-5">
        <div className="p-4 flex flex-wrap gap-3 items-center">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by title, PR number, department, requester..."
              className="form-input pl-9 mb-0"
              style={{ marginBottom: 0 }}
            />
            {search && (
              <button onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Toggle filters */}
          <Button
            variant={activeFilterCount > 0 ? 'orange' : 'outline'}
            size="sm"
            leftIcon={<Filter size={14} />}
            onClick={() => setShowFilters(!showFilters)}
          >
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </Button>

          {/* My requests toggle — for non-requesters */}
          {user?.role !== 'requester' && (
            <button
              onClick={() => setMyOnly(!myOnly)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                myOnly
                  ? 'bg-brand-logo text-white border-brand-logo'
                  : 'bg-white text-brand-muted border-brand-border hover:border-brand-logo hover:text-brand-logo'
              )}
            >
              Mine only
            </button>
          )}
        </div>

        {/* Expanded filter row */}
        {showFilters && (
          <div className="px-4 pb-4 border-t border-brand-border pt-4 flex flex-wrap gap-3 animate-fade-in">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-brand-muted">Status</label>
              <select value={statusF} onChange={e => setStatusF(e.target.value as PRStatus | '')}
                className="form-input bg-white text-xs py-1.5 mb-0 min-w-[180px]" style={{ marginBottom: 0 }}>
                <option value="">All statuses</option>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-brand-muted">Priority</label>
              <select value={priorityF} onChange={e => setPriorityF(e.target.value as Priority | '')}
                className="form-input bg-white text-xs py-1.5 mb-0 min-w-[130px]" style={{ marginBottom: 0 }}>
                <option value="">All priorities</option>
                {(['urgent', 'high', 'medium', 'low'] as Priority[]).map(p => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-brand-muted">Department</label>
              <select value={deptF} onChange={e => setDeptF(e.target.value)}
                className="form-input bg-white text-xs py-1.5 mb-0 min-w-[200px]" style={{ marginBottom: 0 }}>
                <option value="">All departments</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            {activeFilterCount > 0 && (
              <div className="flex flex-col justify-end">
                <button
                  onClick={() => { setStatusF(''); setPriorityF(''); setDeptF(''); setMyOnly(false) }}
                  className="text-xs text-red-500 font-semibold hover:underline flex items-center gap-1"
                >
                  <X size={12} /> Clear filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="card p-6 text-center mb-5">
          <p className="text-red-500 text-sm mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={refetch}>Retry</Button>
        </div>
      )}

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<FileText size={40} />}
            title={search || activeFilterCount > 0 ? 'No results found' : 'No purchase requests yet'}
            description={
              search || activeFilterCount > 0
                ? 'Try adjusting your search or filters'
                : user?.role === 'requester'
                  ? 'Start by creating your first purchase request.'
                  : 'No purchase requests have been submitted yet.'
            }
            action={
              (!search && !activeFilterCount && user?.role === 'requester') ? (
                <Link to="/requests/new"><Button leftIcon={<Plus size={15} />}>New Request</Button></Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <button onClick={() => toggleSort('created_at')} className="flex items-center hover:text-brand-dark">
                      PR # <SortIcon field="created_at" />
                    </button>
                  </th>
                  <th>
                    <button onClick={() => toggleSort('title')} className="flex items-center hover:text-brand-dark">
                      Title <SortIcon field="title" />
                    </button>
                  </th>
                  {user?.role !== 'requester' && <th>Requester</th>}
                  <th>Department</th>
                  <th>
                    <button onClick={() => toggleSort('priority')} className="flex items-center hover:text-brand-dark">
                      Priority <SortIcon field="priority" />
                    </button>
                  </th>
                  <th>Status</th>
                  <th>
                    <button onClick={() => toggleSort('total_estimated')} className="flex items-center hover:text-brand-dark">
                      Value <SortIcon field="total_estimated" />
                    </button>
                  </th>
                  <th>
                    <button onClick={() => toggleSort('required_by')} className="flex items-center hover:text-brand-dark">
                      Req. By <SortIcon field="required_by" />
                    </button>
                  </th>
                  <th>Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => {
                  const isOverdue =
                    r.required_by &&
                    new Date(r.required_by) < new Date() &&
                    !['completed', 'rejected'].includes(r.status)

                  return (
                    <tr
                      key={r.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/requests/${r.id}`)}
                    >
                      <td className="font-mono text-xs text-brand-muted">{r.pr_number}</td>
                      <td>
                        <p className="font-semibold text-brand-dark max-w-[220px] truncate">{r.title}</p>
                        {r.notes && (
                          <p className="text-xs text-brand-muted truncate max-w-[220px]">{r.notes}</p>
                        )}
                      </td>
                      {user?.role !== 'requester' && (
                        <td className="text-sm text-brand-muted">
                          {r.requester?.full_name ?? '—'}
                        </td>
                      )}
                      <td className="text-xs text-brand-muted">{r.department}</td>
                      <td><PriorityBadge priority={r.priority} /></td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="font-semibold text-brand-dark">{formatAED(r.total_estimated)}</td>
                      <td className={cn('text-xs', isOverdue ? 'text-red-500 font-semibold' : 'text-brand-muted')}>
                        {formatDate(r.required_by)}
                        {isOverdue && <span className="block text-[10px]">⚠ Overdue</span>}
                      </td>
                      <td className="text-xs text-brand-muted">{formatDate(r.created_at)}</td>
                      <td onClick={e => e.stopPropagation()}>
                        <Link to={`/requests/${r.id}`}>
                          <Button variant="outline" size="sm" leftIcon={<Eye size={12} />}>View</Button>
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          <div className="px-4 py-3 border-t border-brand-border flex items-center justify-between bg-brand-bg/50">
            <p className="text-xs text-brand-muted">
              Showing {filtered.length} of {requests.length} requests
            </p>
            <p className="text-xs text-brand-muted">
              Total est. value: <span className="font-bold text-brand-dark">
                {formatAED(filtered.reduce((s, r) => s + r.total_estimated, 0))}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
