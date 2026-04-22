import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, FileText, Plus, Users, BarChart2,
  Settings, Bell, ChevronDown, LogOut, ShoppingCart,
  Package, Truck, ClipboardList, UserCog, Menu, X
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROLE_CONFIG } from '@/lib/utils'
import { useAuthStore } from '@/hooks/useAuth'
import { useNotifications } from '@/hooks/useNotifications'
import { formatDateTime } from '@/lib/utils'

// ─── Nav items per role ───────────────────────────────────────────────────────
const NAV_ITEMS = {
  requester: [
    { path: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/requests',       icon: FileText,         label: 'My Requests' },
    { path: '/requests/new',   icon: Plus,             label: 'New Request' },
  ],
  line_manager: [
    { path: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/approvals',      icon: ClipboardList,   label: 'Pending Approvals' },
    { path: '/requests',       icon: FileText,         label: 'All Requests' },
    { path: '/reports',        icon: BarChart2,        label: 'Reports' },
  ],
  purchase_executive: [
    { path: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/quotations',     icon: Package,          label: 'Quotations Queue' },
    { path: '/requests',       icon: FileText,         label: 'All Requests' },
    { path: '/reports',        icon: BarChart2,        label: 'Reports' },
  ],
  purchase_department: [
    { path: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/orders',         icon: ShoppingCart,     label: 'Orders Queue' },
    { path: '/deliveries',     icon: Truck,            label: 'Deliveries' },
    { path: '/requests',       icon: FileText,         label: 'All Requests' },
    { path: '/reports',        icon: BarChart2,        label: 'Reports' },
  ],
  admin: [
    { path: '/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/requests',       icon: FileText,         label: 'All Requests' },
    { path: '/approvals',      icon: ClipboardList,   label: 'Approvals' },
    { path: '/quotations',     icon: Package,          label: 'Quotations' },
    { path: '/orders',         icon: ShoppingCart,     label: 'Orders' },
    { path: '/deliveries',     icon: Truck,            label: 'Deliveries' },
    { path: '/reports',        icon: BarChart2,        label: 'Reports' },
    { path: '/users',          icon: Users,            label: 'Users' },
  ],
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore()
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)

  const navItems = user ? (NAV_ITEMS[user.role] ?? NAV_ITEMS.requester) : []

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const roleLabel = user ? ROLE_CONFIG[user.role]?.label : ''

  return (
    <div className="flex h-screen overflow-hidden">
      {/* ── Mobile sidebar overlay ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={cn(
        'sidebar-bg flex flex-col flex-shrink-0 w-60 h-full z-50 transition-transform duration-300',
        'fixed lg:relative lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <div className="w-9 h-9 bg-brand-logo rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
            <ShoppingCart size={18} className="text-white" />
          </div>
          <div>
            <p className="font-display text-white font-bold text-sm leading-tight">Fresh Fruits Co.</p>
            <p className="text-white/40 text-[10px] leading-tight">Purchase Management</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto text-white/40 lg:hidden">
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {/* Role label */}
          <p className="text-white/30 text-[10px] font-bold uppercase tracking-widest px-3 mb-3">{roleLabel}</p>

          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'nav-item',
                location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path))
                  ? 'nav-item-active'
                  : 'nav-item-inactive'
              )}
            >
              <item.icon size={17} />
              {item.label}
            </Link>
          ))}

          {/* Settings — always shown */}
          <div className="mt-6 pt-4 border-t border-white/10 space-y-0.5">
            <Link
              to="/settings"
              onClick={() => setSidebarOpen(false)}
              className={cn('nav-item', location.pathname.startsWith('/settings') ? 'nav-item-active' : 'nav-item-inactive')}
            >
              <Settings size={17} />Settings
            </Link>
          </div>
        </nav>

        {/* User info */}
        <div className="px-3 py-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-white/5">
            <div className="w-8 h-8 bg-brand-logo rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">
                {user?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-semibold truncate">{user?.full_name}</p>
              <p className="text-white/40 text-[10px] truncate">{user?.department}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* ── Top bar ── */}
        <header className="bg-white border-b border-brand-border h-14 flex items-center px-4 md:px-6 gap-3 flex-shrink-0 z-30">
          {/* Mobile hamburger */}
          <button onClick={() => setSidebarOpen(true)} className="btn-ghost p-2 lg:hidden">
            <Menu size={20} />
          </button>

          {/* Breadcrumb / page title area */}
          <div className="flex-1" />

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => { setNotifOpen(!notifOpen); setUserMenuOpen(false) }}
              className="btn-ghost p-2 rounded-xl relative"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-xl2 border border-brand-border shadow-modal z-50 animate-scale-in overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-brand-border">
                  <h4 className="font-bold text-sm text-brand-dark">Notifications</h4>
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-xs text-brand-logo font-semibold hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-sm text-brand-muted text-center py-8">No notifications yet</p>
                  ) : notifications.map(n => (
                    <div
                      key={n.id}
                      onClick={() => { markRead(n.id); navigate(`/requests/${n.pr_id}`); setNotifOpen(false) }}
                      className={cn(
                        'px-4 py-3 cursor-pointer hover:bg-brand-bg border-b border-brand-border/50 last:border-0',
                        !n.is_read && 'bg-brand-light'
                      )}
                    >
                      {!n.is_read && <div className="w-1.5 h-1.5 bg-brand-logo rounded-full inline-block mr-2 mb-0.5" />}
                      <p className={cn('text-sm', !n.is_read ? 'font-semibold text-brand-dark' : 'text-brand-muted')}>{n.message}</p>
                      <p className="text-[10px] text-brand-muted/60 mt-0.5">{formatDateTime(n.created_at)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User menu */}
          <div className="relative" ref={userRef}>
            <button
              onClick={() => { setUserMenuOpen(!userMenuOpen); setNotifOpen(false) }}
              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-brand-light transition-colors"
            >
              <div className="w-7 h-7 bg-brand-logo rounded-full flex items-center justify-center">
                <span className="text-white text-[11px] font-bold">
                  {user?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </span>
              </div>
              <span className="text-sm font-semibold text-brand-dark hidden md:block">{user?.full_name}</span>
              <ChevronDown size={14} className="text-brand-muted hidden md:block" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 top-12 w-52 bg-white rounded-xl border border-brand-border shadow-modal z-50 animate-scale-in overflow-hidden">
                <div className="px-4 py-3 border-b border-brand-border">
                  <p className="text-sm font-semibold text-brand-dark">{user?.full_name}</p>
                  <p className="text-xs text-brand-muted">{user?.email}</p>
                  <span className="badge bg-brand-light text-brand-green text-[10px] mt-1">{roleLabel}</span>
                </div>
                <div className="p-1">
                  <Link to="/settings/profile" onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm text-brand-dark rounded-lg hover:bg-brand-light">
                    <UserCog size={15} />Profile Settings
                  </Link>
                  <button onClick={handleLogout}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50 w-full">
                    <LogOut size={15} />Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* ── Page content ── */}
        <main className="flex-1 overflow-y-auto bg-brand-bg">
          <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8 animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
