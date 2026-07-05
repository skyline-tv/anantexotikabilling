import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Users,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { LoadingScreen } from '@/components/ui/loading-screen'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types'

const navItems: {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
  roles?: UserRole[]
}[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/purchases', label: 'Purchases', icon: ShoppingCart, roles: ['admin', 'manager'] },
  { to: '/sales', label: 'Sales', icon: Receipt },
  { to: '/staff', label: 'Staff', icon: Users, roles: ['admin'] },
]

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, signOut, role, canManagePurchases, isAdmin, session, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isAuthenticated = !!(session && profile)
  const showSidebar = isAuthenticated && location.pathname !== '/login'

  const visibleNav = navItems.filter((item) => {
    if (!isAuthenticated) return false
    if (item.to === '/purchases') return canManagePurchases
    if (item.to === '/staff') return isAdmin
    if (item.roles) return role !== null && item.roles.includes(role)
    return true
  })

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  if (loading) {
    return <LoadingScreen message="Loading" />
  }

  return (
    <div className="flex min-h-screen">
      {showSidebar && mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[var(--color-foreground)]/20 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {showSidebar && (
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 flex h-screen w-[17rem] flex-col border-r border-[var(--color-sidebar-border)] bg-[var(--color-sidebar)] transition-transform duration-300',
            mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          )}
        >
          <div className="relative shrink-0 border-b border-[var(--color-sidebar-border)] px-5 py-6">
            <BrandLogo variant="sidebar" />
            <button
              className="absolute right-4 top-4 text-[var(--color-gold-dark)] lg:hidden"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="relative flex-1 space-y-1.5 overflow-y-auto p-4">
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--color-gold-dark)]">
              Menu
            </p>
            {visibleNav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'sidebar-nav-active'
                      : 'text-[var(--color-sidebar-muted)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-foreground)]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                        isActive
                          ? 'bg-[var(--color-foreground)]/10'
                          : 'bg-[var(--color-secondary)] group-hover:bg-[var(--color-accent)]',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1">{label}</span>
                    {isActive && <ChevronRight className="h-4 w-4 opacity-60" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="relative shrink-0 border-t border-[var(--color-sidebar-border)] p-4">
            <NavLink
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'mb-4 block rounded-xl bg-[var(--color-sidebar-elevated)] p-4 ring-1 transition-colors',
                  isActive
                    ? 'ring-[var(--color-gold-mid)] bg-[var(--color-secondary)]'
                    : 'ring-[var(--color-sidebar-border)] hover:bg-[var(--color-secondary)] hover:ring-[var(--color-gold-muted)]',
                )
              }
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full gold-gradient font-brand text-sm font-bold text-[var(--color-foreground)]">
                  {profile?.full_name?.charAt(0)?.toUpperCase() ?? 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--color-foreground)]">{profile?.full_name}</p>
                  <p className="text-xs capitalize text-[var(--color-gold-dark)]">{profile?.role}</p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-gold-muted)]" />
              </div>
            </NavLink>
            <Button
              variant="outline"
              className="w-full justify-start gap-2 border-[var(--color-sidebar-border)] bg-transparent text-[var(--color-gold-dark)] hover:border-[var(--color-gold-mid)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-foreground)]"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </aside>
      )}

      <div
        className={cn(
          'relative flex min-h-screen min-w-0 flex-1 flex-col',
          showSidebar && 'lg:ml-[17rem]',
        )}
      >
        {showSidebar && (
          <button
            className="fixed left-4 top-4 z-30 rounded-lg bg-[var(--color-card)] p-2.5 shadow-md ring-1 ring-[var(--color-border)] hover:bg-[var(--color-accent)] lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5 text-[var(--color-gold-dark)]" />
          </button>
        )}

        <main
          className={cn(
            'app-bg flex-1 p-4 lg:p-8',
            showSidebar ? 'pt-16 lg:pt-8' : 'pt-8',
            !showSidebar && location.pathname === '/login' && 'login-page',
          )}
        >
          {children}
        </main>
      </div>
    </div>
  )
}
