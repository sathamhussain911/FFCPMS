import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Settings, User, Bell, Shield, Building,
  Save, Eye, EyeOff, CheckCircle2, Info,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/hooks/useAuth'
import { Button, Alert } from '@/components/ui'
import { DEPARTMENTS, ROLE_CONFIG } from '@/lib/utils'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

// ─── Profile settings ──────────────────────────────────────────────────────────
const profileSchema = z.object({
  full_name:  z.string().min(2, 'Name is required'),
  department: z.string().min(1, 'Department is required'),
})
type ProfileForm = z.infer<typeof profileSchema>

function ProfileSettings() {
  const { user, loadUser } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)

  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<ProfileForm>({
    defaultValues: {
      full_name:  user?.full_name ?? '',
      department: user?.department ?? '',
    },
  })

  const onSubmit = async (data: ProfileForm) => {
    if (!user) return
    setIsLoading(true)
    try {
      const { error } = await supabase
        .from('users')
        .update({ full_name: data.full_name, department: data.department })
        .eq('id', user.id)
      if (error) throw error
      await loadUser()
      toast.success('Profile updated successfully')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Update failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h3 className="font-display font-bold text-brand-dark mb-1">Profile Information</h3>
        <p className="text-sm text-brand-muted">Update your name and department</p>
      </div>

      {/* Avatar display */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 bg-brand-logo rounded-2xl flex items-center justify-center">
          <span className="text-white text-xl font-bold">
            {user?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
          </span>
        </div>
        <div>
          <p className="font-bold text-brand-dark">{user?.full_name}</p>
          <p className="text-sm text-brand-muted">{user?.email}</p>
          <span className="badge bg-brand-light text-brand-logo text-xs mt-1">
            {ROLE_CONFIG[user?.role ?? 'requester']?.label}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="form-group">
          <label className="form-label">Full Name <span className="text-red-500">*</span></label>
          <input {...register('full_name')} className={cn('form-input', errors.full_name && 'border-red-400')} />
          {errors.full_name && <p className="form-error">{errors.full_name.message}</p>}
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <select {...register('department')} className="form-input bg-white">
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="form-group mb-0">
          <label className="form-label">Email Address</label>
          <input
            value={user?.email ?? ''}
            disabled
            className="form-input bg-brand-bg text-brand-muted cursor-not-allowed"
          />
          <p className="text-xs text-brand-muted mt-1">Email cannot be changed. Contact your administrator.</p>
        </div>
      </div>

      <Button
        leftIcon={<Save size={14} />}
        loading={isLoading}
        disabled={!isDirty}
        onClick={handleSubmit(onSubmit)}
      >
        Save Changes
      </Button>
    </div>
  )
}

// ─── Password change ───────────────────────────────────────────────────────────
const passwordSchema = z.object({
  current_password: z.string().min(1, 'Current password required'),
  new_password:     z.string().min(8, 'New password must be at least 8 characters'),
  confirm_password: z.string().min(1, 'Please confirm your password'),
}).refine(d => d.new_password === d.confirm_password, {
  message: "Passwords don't match",
  path: ['confirm_password'],
})
type PasswordForm = z.infer<typeof passwordSchema>

function PasswordSettings() {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(false)
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [success, setSuccess] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  const onSubmit = async (data: PasswordForm) => {
    setIsLoading(true)
    try {
      // Re-authenticate with current password
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: user!.email,
        password: data.current_password,
      })
      if (signInErr) throw new Error('Current password is incorrect')

      const { error } = await supabase.auth.updateUser({ password: data.new_password })
      if (error) throw error

      toast.success('Password changed successfully')
      setSuccess(true)
      reset()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Password change failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h3 className="font-display font-bold text-brand-dark mb-1">Change Password</h3>
        <p className="text-sm text-brand-muted">Update your account password</p>
      </div>

      {success && (
        <Alert type="success" title="Password changed">Your password has been updated successfully.</Alert>
      )}

      <div className="space-y-4">
        <div className="form-group">
          <label className="form-label">Current Password <span className="text-red-500">*</span></label>
          <div className="relative">
            <input
              {...register('current_password')}
              type={showCurrent ? 'text' : 'password'}
              className={cn('form-input pr-10', errors.current_password && 'border-red-400')}
            />
            <button type="button" onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark">
              {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errors.current_password && <p className="form-error">{errors.current_password.message}</p>}
        </div>

        <div className="form-group">
          <label className="form-label">New Password <span className="text-red-500">*</span></label>
          <div className="relative">
            <input
              {...register('new_password')}
              type={showNew ? 'text' : 'password'}
              placeholder="Minimum 8 characters"
              className={cn('form-input pr-10', errors.new_password && 'border-red-400')}
            />
            <button type="button" onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-dark">
              {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errors.new_password && <p className="form-error">{errors.new_password.message}</p>}
        </div>

        <div className="form-group mb-0">
          <label className="form-label">Confirm New Password <span className="text-red-500">*</span></label>
          <input
            {...register('confirm_password')}
            type="password"
            className={cn('form-input', errors.confirm_password && 'border-red-400')}
          />
          {errors.confirm_password && <p className="form-error">{errors.confirm_password.message}</p>}
        </div>
      </div>

      <Button leftIcon={<Shield size={14} />} loading={isLoading} onClick={handleSubmit(onSubmit)}>
        Change Password
      </Button>
    </div>
  )
}

// ─── System info (admin only) ──────────────────────────────────────────────────
function SystemInfo() {
  const info = [
    ['Application',   'FFC Purchase Management System'],
    ['Version',       '1.0.0 (M6 + M7)'],
    ['Database',      'Supabase PostgreSQL'],
    ['Authentication','Supabase Auth'],
    ['Frontend',      'React 18 + TypeScript + Vite'],
    ['Styling',       'Tailwind CSS'],
    ['Deployed On',   'Vercel'],
  ]
  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h3 className="font-display font-bold text-brand-dark mb-1">System Information</h3>
        <p className="text-sm text-brand-muted">Technical details about this installation</p>
      </div>
      <div className="card overflow-hidden">
        {info.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-4 py-3 border-b border-brand-border last:border-0">
            <span className="text-xs font-semibold text-brand-muted uppercase tracking-wide">{k}</span>
            <span className="text-sm font-semibold text-brand-dark">{v}</span>
          </div>
        ))}
      </div>
      <Alert type="info" title="About this system">
        This is a production-grade procurement management system built for Fresh Fruits Company (FFC), UAE.
        All data is stored securely in Supabase with row-level security policies.
      </Alert>
    </div>
  )
}

// ─── Main Settings page ────────────────────────────────────────────────────────
export function SettingsPage() {
  const { user } = useAuthStore()
  const [activeTab, setActiveTab] = useState('profile')

  const tabs = [
    { key: 'profile',  label: 'Profile',   icon: <User size={15} /> },
    { key: 'password', label: 'Password',  icon: <Shield size={15} /> },
    { key: 'system',   label: 'System',    icon: <Info size={15} /> },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Manage your account and system preferences</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar nav */}
        <div className="w-48 flex-shrink-0">
          <div className="card overflow-hidden">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2.5 w-full px-4 py-3 text-sm font-semibold transition-colors text-left border-b border-brand-border last:border-0',
                  activeTab === tab.key
                    ? 'bg-brand-logo text-white'
                    : 'text-brand-muted hover:bg-brand-light hover:text-brand-dark'
                )}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 card">
          <div className="card-body">
            {activeTab === 'profile'  && <ProfileSettings />}
            {activeTab === 'password' && <PasswordSettings />}
            {activeTab === 'system'   && <SystemInfo />}
          </div>
        </div>
      </div>
    </div>
  )
}
