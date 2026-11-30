import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, ChevronRight, X } from 'lucide-react'
import { Logo, cn } from '../ui'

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
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <Logo light />
          <button onClick={onClose} className="lg:hidden" aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-6" aria-label="Freelancer sections">
          {items.map((item) =>
            item.children ? (
              /* ── Collapsible group ────────────────────────────── */
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={expanded.includes(item.id)}
                  aria-controls={`nav-group-${item.id}`}
                  onClick={() => toggle(item.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-400 transition-colors hover:bg-navy-700 hover:text-white"
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate text-left">{item.label}</span>
                  {expanded.includes(item.id)
                    ? <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                    : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
                </button>

                <div
                  id={`nav-group-${item.id}`}
                  className={cn(
                    'grid transition-[grid-template-rows] duration-200 ease-in-out',
                    expanded.includes(item.id) ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="ml-3 space-y-0.5 border-l border-white/10 py-1 pl-3">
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
                                ? 'bg-brand-pale text-brand'
                                : 'text-slate-300 hover:bg-navy-700 hover:text-white'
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
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-brand-pale text-brand'
                    : 'text-slate-300 hover:bg-navy-700 hover:text-white'
                )}>
                <item.icon className="h-4 w-4 shrink-0" />{item.label}
              </NavLink>
            )
          )}
        </nav>
      </aside>
    </>
  )
}
