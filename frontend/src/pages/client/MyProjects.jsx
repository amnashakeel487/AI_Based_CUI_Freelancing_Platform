/**
 * My Projects — /client/projects
 *
 * Lists all projects posted by the authenticated client.
 * Data: GET /api/v1/projects/mine  (ownership enforced server-side)
 * Cancel: PATCH /api/v1/projects/{id}/status  { status: "cancelled" }
 *
 * Falls back to demo data only if the API is unreachable.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, ArrowRight, Briefcase, Calendar, CheckCircle2,
  Clock, FileText, Filter, PlusCircle, Search, TrendingUp,
  X, XCircle,
} from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, DemoNotice, EmptyState,
  ErrorState, LoadingState, Modal, Pagination, StatusBadge, cn, useToast,
} from '../../components/ui'
import { getMyClientProjects, cancelProject, getCategories } from '../../services/projectsService'
import { clearApiCache } from '../../services/api'

// ── constants ─────────────────────────────────────────────────────────────────

const PROJECT_STATUSES = ['open', 'in_progress', 'submitted', 'completed', 'cancelled']

const SORT_OPTIONS = [
  { value: 'newest',      label: 'Newest first' },
  { value: 'oldest',      label: 'Oldest first' },
  { value: 'budget_high', label: 'Budget: high → low' },
  { value: 'budget_low',  label: 'Budget: low → high' },
]

// ── Demo fallback ─────────────────────────────────────────────────────────────

const DEMO = [
  {
    id: 'd1', title: 'Society Event Registration Website',
    category: 'Web Development', description: 'Registration and ticketing site for a campus event with QR check-in.',
    budget: 35000, budget_min: 25000, project_type: 'Fixed price',
    status: 'open', skills: ['React', 'Tailwind', 'Supabase'],
    proposal_count: 5, deadline: '2026-11-30',
  },
  {
    id: 'd2', title: 'Mobile App UI Redesign',
    category: 'UI/UX Design', description: 'Redesign the student portal app experience with a modern interface.',
    budget: 20000, budget_min: 15000, project_type: 'Fixed price',
    status: 'in_progress', skills: ['Figma', 'UI Design'],
    proposal_count: 4, deadline: '2026-12-15',
  },
  {
    id: 'd3', title: 'Campus Promo Video Editing',
    category: 'Media', description: '60-second promotional video for a university tech society.',
    budget: 18000, budget_min: 12000, project_type: 'Fixed price',
    status: 'completed', skills: ['Video Editing', 'Motion Graphics'],
    proposal_count: 2, deadline: '2026-10-10',
  },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtPKR(n) {
  if (n == null) return '—'
  return `PKR ${Number(n).toLocaleString('en-PK')}`
}

function budgetRange(item) {
  if (item.budget_min && item.budget_min !== item.budget) {
    return `${fmtPKR(item.budget_min)} – ${fmtPKR(item.budget)}`
  }
  return fmtPKR(item.budget)
}

const statusColor = {
  open:        'bg-blue-50   text-brand',
  in_progress: 'bg-amber-50  text-amber-700',
  submitted:   'bg-violet-50 text-violet-700',
  completed:   'bg-emerald-50 text-emerald-700',
  cancelled:   'bg-red-50    text-red-600',
}

const statusLabel = {
  open:        'Open',
  in_progress: 'In Progress',
  submitted:   'Under Review',
  completed:   'Completed',
  cancelled:   'Cancelled',
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 rounded-xl border p-4 text-left transition-all hover:shadow-md',
        active
          ? 'border-brand bg-brand text-white shadow-md'
          : 'border-line bg-white text-navy hover:border-brand/40'
      )}
    >
      <span className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
        active ? 'bg-white/20' : 'bg-brand-pale text-brand'
      )}>
        <Icon className={cn('h-5 w-5', active ? 'text-white' : 'text-brand')} />
      </span>
      <div>
        <p className={cn('text-xs font-semibold', active ? 'text-blue-100' : 'text-muted')}>{label}</p>
        <p className={cn('text-2xl font-extrabold leading-tight', active ? 'text-white' : 'text-navy')}>{value}</p>
      </div>
    </button>
  )
}

// ── Project card ──────────────────────────────────────────────────────────────

function ProjectCard({ project, onCancel, onView }) {
  const canCancel = project.status === 'open'
  const hasWorkspace = ['in_progress', 'submitted', 'completed'].includes(project.status)

  return (
    <Card className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={cn(
            'mb-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
            statusColor[project.status] ?? 'bg-slate-100 text-slate-600'
          )}>
            {statusLabel[project.status] ?? project.status}
          </span>
          <h3 className="truncate font-bold text-navy">{project.title}</h3>
          {project.category && (
            <span className="mt-1 inline-flex rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">
              {project.category}
            </span>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-extrabold text-navy">{budgetRange(project)}</p>
          <p className="text-xs text-muted">{project.project_type}</p>
        </div>
      </div>

      {/* Description */}
      {project.description && (
        <p className="line-clamp-2 text-sm text-muted">{project.description}</p>
      )}

      {/* Skills */}
      {project.skills?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {project.skills.slice(0, 4).map(s => (
            <span key={s} className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">{s}</span>
          ))}
          {project.skills.length > 4 && (
            <span className="text-xs text-muted self-center">+{project.skills.length - 4}</span>
          )}
        </div>
      )}

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1">
          <FileText className="h-3.5 w-3.5" />
          {project.proposal_count ?? 0} proposal{project.proposal_count !== 1 ? 's' : ''}
        </span>
        {project.deadline && (
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Deadline: {fmtDate(project.deadline)}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        {hasWorkspace ? (
          <Button size="sm" variant="outline" to={`/client/projects/${project.id}/workspace`}>
            Open Workspace <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={() => onView(project)}>
            View <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
        {project.proposal_count > 0 && (
          <Button size="sm" variant="ghost" to={`/client/proposals?project=${project.id}`}>
            <FileText className="h-3.5 w-3.5" /> Proposals ({project.proposal_count})
          </Button>
        )}
        {canCancel && (
          <button
            type="button"
            onClick={() => onCancel(project)}
            className="ml-auto flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted hover:bg-red-50 hover:text-bad transition-colors"
          >
            <XCircle className="h-3.5 w-3.5" /> Cancel
          </button>
        )}
      </div>
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MyProjects() {
  const toast = useToast()

  // ── data state ──────────────────────────────────────────────────────────────
  const [projects, setProjects]   = useState(null)   // null = not loaded yet
  const [total, setTotal]         = useState(0)
  const [pages, setPages]         = useState(1)
  const [loading, setLoading]     = useState(true)
  const [apiError, setApiError]   = useState(null)
  const [isDemo, setIsDemo]       = useState(false)
  const [categories, setCategories] = useState([])

  // ── filter state ────────────────────────────────────────────────────────────
  const [q,          setQ]          = useState('')
  const [search,     setSearch]     = useState('')   // committed query
  const [statusFilter, setStatusFilter] = useState('') // '' = all
  const [catFilter,  setCatFilter]  = useState('')
  const [sort,       setSort]       = useState('newest')
  const [page,       setPage]       = useState(1)

  // ── cancel dialog ───────────────────────────────────────────────────────────
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling,   setCancelling]   = useState(false)
  const [viewing,      setViewing]      = useState(null)

  // ── fetch ───────────────────────────────────────────────────────────────────
  const load = useCallback(async (params) => {
    setLoading(true)
    setApiError(null)
    try {
      const res = await getMyClientProjects(params)
      setProjects(res.items ?? [])
      setTotal(res.total ?? 0)
      setPages(res.pages ?? 1)
      setIsDemo(false)
    } catch (e) {
      // On error, show empty - don't fallback to demo data
      setProjects([])
      setTotal(0)
      setPages(1)
      setIsDemo(false)
      setApiError(e?.message ?? 'Failed to load projects')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load({ q: search, status: statusFilter, category: catFilter, sort, page })
  }, [load, search, statusFilter, catFilter, sort, page])

  useEffect(() => {
    getCategories().then(c => setCategories(c ?? [])).catch(() => {})
  }, [])

  // ── derived stats ───────────────────────────────────────────────────────────
  const allItems = projects ?? []
  const stats = useMemo(() => {
    // For the stats strip, use the full unfiltered list if demo,
    // or rely on API total for real data (we only have the current page).
    const src = isDemo ? allItems : allItems
    return {
      total:       isDemo ? src.length : total,
      open:        src.filter(p => p.status === 'open').length,
      in_progress: src.filter(p => p.status === 'in_progress').length,
      completed:   src.filter(p => p.status === 'completed').length,
    }
  }, [allItems, isDemo, total])

  // ── cancel handler ──────────────────────────────────────────────────────────
  const confirmCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await cancelProject(cancelTarget.id)
      clearApiCache()
      toast('Project cancelled.')
      setCancelTarget(null)
      load({ q: search, status: statusFilter, category: catFilter, sort, page })
    } catch (e) {
      toast(e?.message ?? 'Failed to cancel project.', 'error')
    } finally {
      setCancelling(false)
    }
  }

  // ── search submit ───────────────────────────────────────────────────────────
  const submitSearch = (e) => {
    e.preventDefault()
    setSearch(q)
    setPage(1)
  }

  const clearFilters = () => {
    setQ(''); setSearch(''); setStatusFilter(''); setCatFilter(''); setSort('newest'); setPage(1)
  }

  const hasActiveFilters = search || statusFilter || catFilter || sort !== 'newest'

  // ── stat card click → toggle status filter ──────────────────────────────────
  const toggleStatusFilter = (s) => {
    setStatusFilter(prev => prev === s ? '' : s)
    setPage(1)
  }

  return (
    <div className="space-y-6 animate-rise">

      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">My Projects</h1>
          <p className="mt-1 text-sm text-muted">Manage and track all your posted projects.</p>
        </div>
        <Button to="/client/projects/post" size="md">
          <PlusCircle className="h-4 w-4" /> Post a Project
        </Button>
      </div>

      {/* Demo notice */}
      {isDemo && (
        <DemoNotice>
          Showing demo projects — backend returned: "{apiError}". Real projects will appear once the API is reachable.
        </DemoNotice>
      )}

      {/* Stats strip (clickable to filter) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Projects"  value={stats.total}       icon={Briefcase}   active={false}                              onClick={clearFilters} />
        <StatCard label="Open"            value={stats.open}        icon={Clock}       active={statusFilter === 'open'}            onClick={() => toggleStatusFilter('open')} />
        <StatCard label="In Progress"     value={stats.in_progress} icon={TrendingUp}  active={statusFilter === 'in_progress'}     onClick={() => toggleStatusFilter('in_progress')} />
        <StatCard label="Completed"       value={stats.completed}   icon={CheckCircle2} active={statusFilter === 'completed'}       onClick={() => toggleStatusFilter('completed')} />
      </div>

      {/* Search + filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          {/* Search */}
          <form onSubmit={submitSearch} className="flex min-w-0 flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search by project title…"
                className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <Button type="submit" size="sm">Search</Button>
          </form>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {PROJECT_STATUSES.map(s => (
              <option key={s} value={s}>{statusLabel[s] ?? s}</option>
            ))}
          </select>

          {/* Category filter */}
          {categories.length > 0 && (
            <select
              value={catFilter}
              onChange={e => { setCatFilter(e.target.value); setPage(1) }}
              className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          )}

          {/* Sort */}
          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Sort projects"
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          {/* Clear filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-muted hover:border-bad hover:bg-red-50 hover:text-bad transition-colors"
            >
              <X className="h-4 w-4" /> Clear
            </button>
          )}
        </div>

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap gap-2">
            {search && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                Search: "{search}"
                <button onClick={() => { setQ(''); setSearch('') }}><X className="h-3 w-3" /></button>
              </span>
            )}
            {statusFilter && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                Status: {statusLabel[statusFilter]}
                <button onClick={() => setStatusFilter('')}><X className="h-3 w-3" /></button>
              </span>
            )}
            {catFilter && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                Category: {catFilter}
                <button onClick={() => setCatFilter('')}><X className="h-3 w-3" /></button>
              </span>
            )}
          </div>
        )}
      </Card>

      {/* Project grid */}
      {loading ? (
        <LoadingState label="Loading your projects…" />
      ) : apiError && !isDemo ? (
        <ErrorState
          title="Could not load projects"
          text={apiError}
          onRetry={() => load({ q: search, status: statusFilter, category: catFilter, sort, page })}
        />
      ) : allItems.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No projects found"
          text={hasActiveFilters
            ? 'No projects match your current filters. Try clearing them.'
            : "You haven't posted any projects yet."}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters}>Clear Filters</Button>
              )}
              <Button size="sm" to="/client/projects/post">
                <PlusCircle className="h-4 w-4" /> Post Your First Project
              </Button>
            </div>
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-muted">
            <span>{total} project{total !== 1 ? 's' : ''}</span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {allItems.map(p => (
              <ProjectCard key={p.id} project={p} onCancel={setCancelTarget} onView={setViewing} />
            ))}
          </div>

          <Pagination page={page} pages={pages} onChange={setPage} />
        </>
      )}

      {/* Project detail modal */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        size="lg"
        title={viewing?.title || 'Project Details'}
        footer={
          <>
            <Button variant="outline" onClick={() => setViewing(null)}>Close</Button>
            {viewing && (
              <Button to={`/client/proposals?project=${viewing.id}`} onClick={() => setViewing(null)}>
                View Proposals ({viewing.proposal_count ?? 0})
              </Button>
            )}
          </>
        }
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
                statusColor[viewing.status] ?? 'bg-slate-100 text-slate-600'
              )}>
                {statusLabel[viewing.status] ?? viewing.status}
              </span>
              {viewing.category && (
                <span className="rounded-md bg-brand-pale px-2 py-0.5 text-xs font-medium text-brand">
                  {viewing.category}
                </span>
              )}
              <span className="text-xs text-muted">{viewing.project_type}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-page p-4 text-sm">
              <div>
                <p className="text-xs text-muted">Budget</p>
                <p className="font-bold text-navy">{budgetRange(viewing)}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Deadline</p>
                <p className="font-bold text-navy">{viewing.deadline ? fmtDate(viewing.deadline) : 'No fixed deadline'}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Proposals</p>
                <p className="font-bold text-navy">{viewing.proposal_count ?? 0}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Type</p>
                <p className="font-bold text-navy">{viewing.project_type || 'Fixed price'}</p>
              </div>
            </div>

            {viewing.description && (
              <div>
                <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Description</h4>
                <p className="whitespace-pre-line text-sm leading-relaxed text-navy">{viewing.description}</p>
              </div>
            )}

            {viewing.skills?.length > 0 && (
              <div>
                <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Required Skills</h4>
                <div className="flex flex-wrap gap-1.5">
                  {viewing.skills.map(s => (
                    <span key={s} className="rounded-md bg-brand-pale px-2.5 py-1 text-xs font-medium text-brand">{s}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Cancel confirmation dialog */}
      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        title="Cancel Project"
        text={`Are you sure you want to cancel "${cancelTarget?.title}"? This will close the project to new proposals. You cannot undo this action.`}
        confirmLabel={cancelling ? 'Cancelling…' : 'Yes, Cancel Project'}
        danger
      />
    </div>
  )
}
