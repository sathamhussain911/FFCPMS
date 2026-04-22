import { supabase } from '@/lib/supabase'
import type { User, UserRole } from '@/types'

// ─── Fetch all users ───────────────────────────────────────────────────────────
export async function fetchAllUsers(): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('full_name')
  if (error) throw error
  return (data ?? []) as User[]
}

// ─── Create user ───────────────────────────────────────────────────────────────
// Uses the anon key — in production this should be a server-side edge function
// For now we use service role via the admin API endpoint
export async function createUser(payload: {
  email: string
  password: string
  full_name: string
  role: UserRole
  department: string
  manager_id?: string
}): Promise<User> {
  // 1. Create auth user (requires service role — handled via Supabase Auth Admin)
  // For client-side we call a Supabase Edge Function or use signUp with email confirm
  const { data: authData, error: authErr } = await supabase.auth.signUp({
    email: payload.email,
    password: payload.password,
    options: {
      data: { full_name: payload.full_name },
    },
  })
  if (authErr) throw authErr
  if (!authData.user) throw new Error('Failed to create auth user')

  const userId = authData.user.id

  // 2. Insert profile
  const { data, error: profileErr } = await supabase
    .from('users')
    .insert({
      id:         userId,
      email:      payload.email,
      full_name:  payload.full_name,
      role:       payload.role,
      department: payload.department,
      manager_id: payload.manager_id ?? null,
      is_active:  true,
    })
    .select()
    .single()

  if (profileErr) throw profileErr
  return data as User
}

// ─── Update user profile ───────────────────────────────────────────────────────
export async function updateUser(
  userId: string,
  updates: Partial<Pick<User, 'full_name' | 'role' | 'department' | 'manager_id' | 'is_active'>>
): Promise<User> {
  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single()
  if (error) throw error
  return data as User
}

// ─── Deactivate / reactivate user ──────────────────────────────────────────────
export async function setUserActive(userId: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('users')
    .update({ is_active: isActive })
    .eq('id', userId)
  if (error) throw error
}

// ─── Reset user password (admin) ───────────────────────────────────────────────
export async function sendPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error) throw error
}

// ─── Fetch system stats for admin overview ─────────────────────────────────────
export async function fetchAdminStats() {
  const [usersRes, prsRes] = await Promise.all([
    supabase.from('users').select('id, role, is_active, department'),
    supabase.from('purchase_requests').select('id, status, total_estimated, created_at'),
  ])

  const users = (usersRes.data ?? []) as Array<Record<string, unknown>>
  const prs   = (prsRes.data   ?? []) as Array<Record<string, unknown>>

  const activeUsers    = users.filter(u => u.is_active)
  const inactiveUsers  = users.filter(u => !u.is_active)
  const byRole: Record<string, number> = {}
  activeUsers.forEach(u => {
    const r = u.role as string
    byRole[r] = (byRole[r] ?? 0) + 1
  })

  const thisMonth = new Date().toISOString().slice(0, 7)
  const prsThisMonth = prs.filter(p => (p.created_at as string).startsWith(thisMonth))
  const totalSpend   = prs
    .filter(p => p.status === 'completed')
    .reduce((s, p) => s + (p.total_estimated as number), 0)

  const deptSet = new Set(users.map(u => u.department as string))

  return {
    total_users:        users.length,
    active_users:       activeUsers.length,
    inactive_users:     inactiveUsers.length,
    by_role:            byRole,
    total_departments:  deptSet.size,
    total_prs:          prs.length,
    prs_this_month:     prsThisMonth.length,
    total_spend_aed:    totalSpend,
  }
}
