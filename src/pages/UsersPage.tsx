import { useState, useEffect, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Users, Plus, Edit, UserX, UserCheck, Key,
  Shield, Building, Mail, Search, Filter,
  ChevronDown, Check, X, AlertTriangle,
} from 'lucide-react'
import {
  fetchAllUsers, createUser, updateUser,
  setUserActive, sendPasswordReset, fetchAdminStats,
} from '@/lib/adminApi'
import { useAuthStore } from '@/hooks/useAuth'
import {
  Button, Modal, Alert, PageLoader, EmptyState, ConfirmDialog,
} from '@/components/ui'
import { DEPARTMENTS, ROLE_CONFIG, formatDate } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { User, UserRole } from '@/types'
import toast from 'react-hot-toast'

// ─── Schemas ───────────────────────────────────────────────────────────────────
const createSchema = z.object({
  full_name:  z.string().min(2, 'Full name is required'),
  email:      z.string().email('Valid email required'),
  password:   z.string().min(8, 'Password must be at least 8 characters'),
  role:       z.enum(['requester','line_manager','purchase_executive','purchase_department','admin']),
  department: z.string().min(1, 'Department is required'),
  manager_id: z.string().optional(),
})
const editSchema = z.object({
  full_name:  z.string().min(2, 'Full name is required'),
  role:       z.enum(['requester','line_manager','purchase_executive','purchase_department','admin']),
  department: z.string().min(1, 'Department is required'),
  manager_id: z.string().optional(),
})
type CreateFormData = z.infer<typeof createSchema>
type EditFormData   = z.infer<typeof editSchema>

// ─── Role badge ────────────────────────────────────────────────────────────────
function RoleBadge({ role }: { role: UserRole }) {
  const cfg = ROLE_CONFIG[role]
  return (
    <span className="badge" style={{ background: `${cfg.color}15`, color: cfg.color }}>
      {cfg.label}
    </span>
  )
}

// ─── User avatar ───────────────────────────────────────────────────────────────
function Avatar({ user, size = 'sm' }: { user: User; size?: 'sm' | 'md' | 'lg' }) {
  const initials = user.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'md' ? 'w-10 h-10 text-sm' : 'w-12 h-12 text-base'
  return (
    <div className={cn('rounded-full bg-brand-logo flex items-center justify-center flex-shrink-0 font-bold text-white', sizeClass)}>
      {initials}
    </div>
  )
}

// ─── Create User Modal ─────────────────────────────────────────────────────────
function CreateUserModal({
  isOpen, onClose, onCreated, managers,
}: {
  isOpen: boolean
  onClose: () => void
  onCreated: () => void
  managers: User[]
}) {
  const [isLoading, setIsLoading] = useState(false)
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<CreateFormData>({
    resolver: zodResolver(createSchema),
    defaultValues: { role: 'requester', department: '' },
  })
  const role = watch('role')

  const onSubmit = async (data: CreateFormData) => {
    setIsLoading(true)
    try {
      await createUser({
        ...data,
        manager_id: data.manager_id || undefined,
      })
      toast.success(`User ${data.full_name} created successfully`)
      reset()
      onCreated()
      onClose()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to create user')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New User"
      subtitle="Add a new FFC staff member to the system"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button loading={isLoading} onClick={handleSubmit(onSubmit)} leftIcon={<Plus size={14} />}>
            Create User
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Alert type="info" title="Email confirmation">
          A confirmation email will be sent to the new user. They must verify their email before logging in.
        </Alert>

        <div className="grid grid-cols-2 gap-4">
          <div className="form-group">
            <label className="form-label">Full Name <span className="text-red-500">*</span></label>
            <input {...register('full_name')} className={cn('form-input', errors.full_name && 'border-red-400')} placeholder="e.g. Ahmed Al-Rashidi" />
            {errors.full_name && <p className="form-error">{errors.full_name.message}</p>}
          </div>
          <div className="form-group">
            <label className="form-label">Email Address <span className="text-red-500">*</span></label>
            <input {...register('email')} type="email" className={cn('form-input', errors.email && 'border-red-400')} placeholder="name@freshfruits.ae" />
            {errors.email && <p className="form-error">{errors.email.message}</p>}
          </div>
          <div className="form-group">
            <label className="form-label">Password <span className="text-red-500">*</span></label>
            <input {...register('password')} type="password" className={cn('form-input', errors.password && 'border-red-400')} placeholder="Min. 8 characters" />
            {errors.password && <p className="form-error">{errors.password.message}</p>}
          </div>
          <div className="form-group">
            <label className="form-label">Department <span className="text-red-500">*</span></label>
            <select {...register('department')} className={cn('form-input bg-white', errors.department && 'border-red-400')}>
              <option value="">Select department...</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            {errors.department && <p className="form-error">{errors.department.message}</p>}
          </div>
          <div className="form-group col-span-2">
            <label className="form-label">Role <span className="text-red-500">*</span></label>
            <select {...register('role')} className="form-input bg-white">
              {Object.entries(ROLE_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          {role === 'requester' && (
            <div className="form-group col-span-2">
              <label className="form-label">Line Manager</label>
              <select {...register('manager_id')} className="form-input bg-white">
                <option value="">Select manager...</option>
                {managers.map(m => (
                  <option key={m.id} value={m.id}>{m.full_name} ({m.department})</option>
                ))}
              </select>
              <p className="text-xs text-brand-muted mt-1">Required for requesters to submit purchase requests</p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

// ─── Edit User Modal ───────────────────────────────────────────────────────────
function EditUserModal({
  isOpen, onClose, user: targetUser, onUpdated, managers,
}: {
  isOpen: boolean
  onClose: () => void
  user: User
  onUpdated: () => void
  managers: User[]
}) {
  const [isLoading, setIsLoading] = useState(false)
  const { register, handleSubmit, watch, formState: { errors } } = useForm<EditFormData>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      full_name:  targetUser.full_name,
      role:       targetUser.role,
      department: targetUser.department,
      manager_id: targetUser.manager_id ?? '',
    },
  })
  const role = watch('role')

  const onSubmit = async (data: EditFormData) => {
    setIsLoading(true)
    try {
      await updateUser(targetUser.id, {
        full_name:  data.full_name,
        role:       data.role,
        department: data.department,
        manager_id: data.manager_id || undefined,
      })
      toast.success('User updated successfully')
      onUpdated()
      onClose()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update user')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit — ${targetUser.full_name}`}
      subtitle={targetUser.email}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
          <Button loading={isLoading} onClick={handleSubmit(onSubmit)}>Save Changes</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="form-group">
          <label className="form-label">Full Name <span className="text-red-500">*</span></label>
          <input {...register('full_name')} className={cn('form-input', errors.full_name && 'border-red-400')} />
          {errors.full_name && <p className="form-error">{errors.full_name.message}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="form-group">
            <label className="form-label">Role</label>
            <select {...register('role')} className="form-input bg-white">
              {Object.entries(ROLE_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select {...register('department')} className="form-input bg-white">
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        {role === 'requester' && (
          <div className="form-group">
            <label className="form-label">Line Manager</label>
            <select {...register('manager_id')} className="form-input bg-white">
              <option value="">None</option>
              {managers.filter(m => m.id !== targetUser.id).map(m => (
                <option key={m.id} value={m.id}>{m.full_name} ({m.department})</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </Modal>
  )
}

// ─── Main Users page ───────────────────────────────────────────────────────────
export function UsersPage() {
  const { user: currentUser } = useAuthStore()
  const [users,       setUsers]       = useState<User[]>([])
  const [stats,       setStats]       = useState<Awaited<ReturnType<typeof fetchAdminStats>> | null>(null)
  const [isLoading,   setIsLoading]   = useState(true)
  const [search,      setSearch]      = useState('')
  const [roleFilter,  setRoleFilter]  = useState<UserRole | ''>('')
  const [showCreate,  setShowCreate]  = useState(false)
  const [editTarget,  setEditTarget]  = useState<User | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const [u, s] = await Promise.all([fetchAllUsers(), fetchAdminStats()])
      setUsers(u)
      setStats(s)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to load users')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  if (currentUser?.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto mt-10">
        <Alert type="danger" title="Access Denied">User management is only accessible to Administrators.</Alert>
      </div>
    )
  }

  const managers = users.filter(u => u.role === 'line_manager' && u.is_active)

  const filtered = users.filter(u => {
    const matchSearch = !search || u.full_name.toLowerCase().includes(search.toLowerCase()) ||
                        u.email.toLowerCase().includes(search.toLowerCase()) ||
                        u.department.toLowerCase().includes(search.toLowerCase())
    const matchRole = !roleFilter || u.role === roleFilter
    return matchSearch && matchRole
  })

  const handleToggleActive = async () => {
    if (!deactivateTarget) return
    setActionLoading(true)
    try {
      await setUserActive(deactivateTarget.id, !deactivateTarget.is_active)
      toast.success(`User ${deactivateTarget.is_active ? 'deactivated' : 'reactivated'} successfully`)
      await load()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActionLoading(false)
      setDeactivateTarget(null)
    }
  }

  const handlePasswordReset = async (u: User) => {
    try {
      await sendPasswordReset(u.email)
      toast.success(`Password reset email sent to ${u.email}`)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to send reset email')
    }
  }

  if (isLoading) return <PageLoader message="Loading users..." />

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="page-header mb-0">
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">{stats?.active_users ?? 0} active users across {stats?.total_departments ?? 0} departments</p>
        </div>
        <Button leftIcon={<Plus size={15} />} onClick={() => setShowCreate(true)}>
          Add User
        </Button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          {Object.entries(stats.by_role).map(([role, count]) => (
            <div key={role} className="card p-4">
              <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-1">
                {ROLE_CONFIG[role as UserRole]?.label ?? role}
              </p>
              <p className="font-display text-2xl font-bold text-brand-dark">{count}</p>
            </div>
          ))}
          <div className="card p-4">
            <p className="text-xs font-semibold text-brand-muted uppercase tracking-wide mb-1">Inactive</p>
            <p className="font-display text-2xl font-bold text-red-500">{stats.inactive_users}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card mb-5">
        <div className="p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, email, or department..."
              className="form-input pl-9"
              style={{ marginBottom: 0 }}
            />
          </div>
          <select
            value={roleFilter}
            onChange={e => setRoleFilter(e.target.value as UserRole | '')}
            className="form-input bg-white text-sm py-2 min-w-[170px]"
            style={{ marginBottom: 0 }}
          >
            <option value="">All roles</option>
            {Object.entries(ROLE_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          {(search || roleFilter) && (
            <button
              onClick={() => { setSearch(''); setRoleFilter('') }}
              className="text-xs text-red-500 font-semibold flex items-center gap-1 hover:underline"
            >
              <X size={12} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Users table */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Users size={36} />}
            title="No users found"
            description={search ? 'Try adjusting your search.' : 'No users match the selected filter.'}
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Manager</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => {
                  const manager = users.find(m => m.id === u.manager_id)
                  const isSelf  = u.id === currentUser?.id
                  return (
                    <tr key={u.id} className={cn(!u.is_active && 'opacity-55')}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar user={u} size="sm" />
                          <div>
                            <p className="font-semibold text-brand-dark flex items-center gap-1.5">
                              {u.full_name}
                              {isSelf && <span className="badge bg-brand-light text-brand-logo text-[10px]">You</span>}
                            </p>
                            <p className="text-xs text-brand-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td><RoleBadge role={u.role} /></td>
                      <td className="text-sm text-brand-muted">{u.department}</td>
                      <td className="text-sm text-brand-muted">
                        {manager ? (
                          <div className="flex items-center gap-1.5">
                            <Avatar user={manager} size="sm" />
                            <span>{manager.full_name}</span>
                          </div>
                        ) : '—'}
                      </td>
                      <td>
                        <span className={cn(
                          'badge',
                          u.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        )}>
                          {u.is_active ? '● Active' : '○ Inactive'}
                        </span>
                      </td>
                      <td className="text-xs text-brand-muted">{formatDate(u.created_at)}</td>
                      <td>
                        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => setEditTarget(u)}
                            title="Edit user"
                            className="p-1.5 rounded-lg text-brand-muted hover:text-brand-logo hover:bg-brand-light transition-colors"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handlePasswordReset(u)}
                            title="Send password reset"
                            className="p-1.5 rounded-lg text-brand-muted hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          >
                            <Key size={14} />
                          </button>
                          {!isSelf && (
                            <button
                              onClick={() => setDeactivateTarget(u)}
                              title={u.is_active ? 'Deactivate user' : 'Reactivate user'}
                              className={cn(
                                'p-1.5 rounded-lg transition-colors',
                                u.is_active
                                  ? 'text-brand-muted hover:text-red-500 hover:bg-red-50'
                                  : 'text-brand-muted hover:text-green-600 hover:bg-green-50'
                              )}
                            >
                              {u.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-brand-border bg-brand-bg/50 flex items-center justify-between">
            <p className="text-xs text-brand-muted">
              Showing {filtered.length} of {users.length} users
            </p>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateUserModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={load}
        managers={managers}
      />

      {editTarget && (
        <EditUserModal
          isOpen={!!editTarget}
          onClose={() => setEditTarget(null)}
          user={editTarget}
          onUpdated={load}
          managers={managers}
        />
      )}

      {deactivateTarget && (
        <ConfirmDialog
          isOpen={!!deactivateTarget}
          onClose={() => setDeactivateTarget(null)}
          onConfirm={handleToggleActive}
          title={deactivateTarget.is_active ? 'Deactivate User' : 'Reactivate User'}
          message={
            deactivateTarget.is_active
              ? `Are you sure you want to deactivate ${deactivateTarget.full_name}? They will no longer be able to log in.`
              : `Reactivate ${deactivateTarget.full_name}? They will be able to log in again.`
          }
          confirmLabel={deactivateTarget.is_active ? 'Deactivate' : 'Reactivate'}
          variant={deactivateTarget.is_active ? 'danger' : 'primary'}
          loading={actionLoading}
        />
      )}
    </div>
  )
}
