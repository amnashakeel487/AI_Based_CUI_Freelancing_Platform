import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, ChevronRight, LogOut, ShieldCheck, Sparkles, X } from 'lucide-react'
import { Avatar, Logo, cn } from '../ui'
import { useAuth } from '../../context/AuthContext'

/** Does the current path correspond to this nav item (including nested routes)? */
function isRouteActive(pathname, to) {
  return pathname === to || pathname.startsWith(`${to}/`)
}

/** Group containing the child that matches the current route (or null). */
function activeGroupOf(items, pathname) {
  for (const item of items) {
    if (!item.children) continue
    if (item.children.some((c) => isRouteActive(pathname, c.to))) return item.id
  }
  return null
}

export default function Sidebar({ items, open, onClose }) {
  const { pathname } = useLocation()
  const nav = useNavigate()
  const { user, signOut } = useAuth()

  const displayName = user?.full_name || user?.email || 'Member'
  const roleText = user?.role === 'client' ? 'Client' : user?.role === 'admin' ? 'Admin' : 'Freelancer'
  const quickAction = user?.role === 'client'
    ? { label: 'Post a Project', to: '/client/projects/post', desc: 'Find CUI talent for your work' }
    : { label: 'Browse Projects', to: '/freelancer/projects', desc: 'Explore open opportunities' }

  const handleLogout = async () => {
    onClose?.()
    await signOut()
    nav('/login')
  }

  // Set of expanded group ids. The active route's group is always included
  // (union, so manually opened groups stay open across navigation).
  const [expanded, setExpanded] = useState(() => {
    const g = activeGroupOf(items, pathname)
    return g ? [g] : []
  })

  // Keep the active group open on every route change (covers direct URL
  // access, browser refresh, and Back/Forward navigation).
  useEffect(() => {
    const g = activeGroupOf(items, pathname)
    if (!g) return
    setExpanded((prev) => (prev.includes(g) ? prev : [...prev, g]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  const toggle = (id) =>
    setExpanded((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]))

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-navy/50 lg:hidden" onClick={onClose} />}
      <aside aria-label="Main navigation"
        className={cn('fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-navy text-white transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Logo light />
          <button onClick={onClose} className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4" aria-label="Workspace sections">
          {items.map((item) =>
            item.children ? (
              /* ── Collapsible group ────────────────────────────── */
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={expanded.includes(item.id)}
                  aria-controls={`nav-group-${item.id}`}
                  onClick={() => toggle(item.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors',
                    item.children.some((c) => isRouteActive(pathname, c.to))
                      ? 'bg-white/[0.08] text-white'
                      : 'text-slate-300/90 hover:bg-white/[0.06] hover:text-white'
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0 text-[#5AA2FF]" />
                  <span className="flex-1 truncate text-left">{item.label}</span>
                  {expanded.includes(item.id)
                    ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                </button>

                <div
                  id={`nav-group-${item.id}`}
                  className={cn(
                    'grid transition-[grid-template-rows] duration-200 ease-in-out',
                    expanded.includes(item.id) ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="ml-3.5 mt-1 space-y-0.5 border-l border-white/10 py-1 pl-3">
                      {item.children.map(({ to, label, icon: Icon }) => {
                        const isChildActive =
                          isRouteActive(pathname, to) &&
                          !item.children.some(
                            (other) =>
                              other.to !== to &&
                              other.to.length > to.length &&
                              isRouteActive(pathname, other.to)
                          )
                        return (
                          <NavLink key={to} to={to} onClick={onClose} end={false}
                            className={cn(
                              'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                              isChildActive
                                ? 'bg-brand-pale text-brand font-semibold shadow-sm'
                                : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                            )}>
                            <Icon className="h-4 w-4 shrink-0" />{label}
                          </NavLink>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ── Direct link (Dashboard) ───────────────────────── */
              <NavLink key={item.to} to={item.to} onClick={onClose}
                className={({ isActive }) => cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-brand-pale text-brand shadow-sm'
                    : 'text-slate-200 hover:bg-white/[0.06] hover:text-white'
                )}>
                <item.icon className="h-4 w-4 shrink-0" />{item.label}
              </NavLink>
            )
          )}
        </nav>

        {/* Bottom Workspace Highlight + User & Logout Footer */}
        <div className="mt-auto shrink-0 space-y-3 border-t border-white/10 p-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.06] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#7DB2FF]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>CUI Verified Workspace</span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
              {quickAction.desc}
            </p>
            <Link
              to={quickAction.to}
              onClick={onClose}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-brand-dark"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {quickAction.label}
            </Link>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] px-2.5 py-2">
            <Avatar name={displayName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">{displayName}</p>
              <p className="text-[11px] text-slate-400">{roleText}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Log out
          </button>
        </div>
      </aside>
    </>
  )
}
