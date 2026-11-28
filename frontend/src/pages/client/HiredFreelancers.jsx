/**
 * Hired Freelancers — /client/hired-freelancers
 *
 * Shows all freelancers hired by the authenticated client
 * (i.e. accepted proposals on the client's projects).
 *
 * API: GET /api/v1/client/hired-freelancers/
 * Data: agreed_amount comes from bids.amount (the proposal),
 *       NOT from projects.budget — these are different values.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase, Calendar, CheckCircle2, Clock, Search,
  Star, TrendingUp, Users, X,
} from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState,
  ErrorState, LoadingState, Pagination, StatusBadge, cn, useToast,
} from '../../components/ui'
import { getHiredFreelancers } from '../../services/bidsService'

// ── constants ─────────────────────────────────────────────────────────────────

const PROJECT_STATUSES = [
  { value: 'in_progress', label: 'In Progress' },
  { value: 'submitted',   label: 'Under Review' },
  { value: 'completed',   label: 'Completed' },
  { value: 'open',        label: 'Open' },
  { value: 'cancelled',   label: 'Cancelled' },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function fmtPKR(n) {
  if (n == null) return '—'
  return `PKR ${Number(n).toLocaleString('en-PK')}`
}

function Initials({ name, url, size = 'md' }) {
  const cls = { sm: 'h-10 w-10 text-sm', md: 'h-12 w-12 text-sm', lg: 'h-16 w-16 text-base' }[size]
  const initials = (name || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()
  if (url) return <img src={url} alt={name} className={cn('shrink-0 rounded-full object-cover', cls)} />
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white', cls)}>
      {initials}
    </span>
  )
}

// ── Stat card ──────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, color = 'brand', active, onClick }) {
  const palette = {
    brand:  { a: 'bg-brand text-white border-brand',   i: 'bg-brand-pale text-brand' },
    amber:  { a: 'bg-amber-500 text-white border-amber-500', i: 'bg-amber-50 text-amber-600' },
    green:  { a: 'bg-emerald-600 text-white border-emerald-600', i: 'bg-emerald-50 text-emerald-600' },
    purple: { a: 'bg-violet-600 text-white border-violet-600', i: 'bg-violet-50 text-violet-600' },
  }
  const c = palette[color] || palette.brand
  return (
    <button type="button" onClick={onClick}
      className={cn('flex items-center gap-3 rounded-xl border p-4 text-left transition-all hover:shadow-md',
        active ? c.a : 'bg-white border-line hover:border-brand/40')}>
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', active ? 'bg-white/20' : c.i)}>
        <Icon className={cn('h-5 w-5', active && 'text-white')} />
      </span>
      <div>
        <p className={cn('text-xs font-semibold', active ? 'opacity-80' : 'text-muted')}>{label}</p>
        <p className="text-2xl font-extrabold leading-tight">{value}</p>
      </div>
    </button>
  )
}

// ── Hired freelancer card ──────────────────────────────────────────────────────

function HiredCard({ item }) {
  return (
    <Card className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
      {/* Freelancer identity */}
      <div className="flex items-start gap-3">
        <Initials name={item.freelancer_name} url={item.freelancer_avatar_url} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold text-navy">{item.freelancer_name}</h3>
          {item.freelancer_headline && (
            <p className="truncate text-sm text-muted">{item.freelancer_headline}</p>
          )}
        </div>
        <StatusBadge status={item.project_status} />
      </div>

      {/* Project */}
      <div className="rounded-lg border border-line bg-page px-3 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Project</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-navy">{item.project_title}</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-page px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Agreed Amount</p>
          <p className="mt-0.5 text-sm font-extrabold text-navy">{fmtPKR(item.agreed_amount)}</p>
          <p className="text-[10px] text-muted">Proposal bid</p>
        </div>
        <div className="rounded-lg bg-page px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Delivery</p>
          <p className="mt-0.5 text-sm font-extrabold text-navy">
            {item.delivery_days} day{item.delivery_days !== 1 ? 's' : ''}
          </p>
          {item.accepted_at && (
            <p className="text-[10px] text-muted">Hired {fmtDate(item.accepted_at)}</p>
          )}
        </div>
      </div>

      {/* Skills */}
      {item.freelancer_skills?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {item.freelancer_skills.slice(0, 4).map(s => (
            <span key={s.name} className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">
              {s.name}
            </span>
          ))}
          {item.freelancer_skills.length > 4 && (
            <span className="text-xs text-muted self-center">+{item.freelancer_skills.length - 4}</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        <Button size="sm" variant="outline" to={`/client/freelancers/${item.freelancer_id}`}>
          View Profile
        </Button>
        <Button size="sm" variant="ghost" to={`/client/projects/${item.project_id}/workspace`}>
          Open Workspace
        </Button>
      </div>
    </Card>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function HiredFreelancers() {
  // ── data ─────────────────────────────────────────────────────────────────
  const [items,    setItems]    = useState(null)
  const [total,    setTotal]    = useState(0)
  const [pages,    setPages]    = useState(1)
  const [loading,  setLoading]  = useState(true)
  const [apiError, setApiError] = useState(null)

  // summary stats from API
  const [totalHired,     setTotalHired]     = useState(0)
  const [activeCount,    setActiveCount]    = useState(0)
  const [completedCount, setCompletedCount] = useState(0)

  // ── filters ───────────────────────────────────────────────────────────────
  const [q,            setQ]           = useState('')
  const [search,       setSearch]      = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sort,         setSort]        = useState('newest')
  const [page,         setPage]        = useState(1)

  // ── fetch ─────────────────────────────────────────────────────────────────
  const load = useCallback(async (params) => {
    setLoading(true)
    setApiError(null)
    try {
      const res = await getHiredFreelancers(params)
      setItems(res.items ?? [])
      setTotal(res.total ?? 0)
      setPages(res.pages ?? 1)
      setTotalHired(res.total_hired ?? 0)
      setActiveCount(res.active_count ?? 0)
      setCompletedCount(res.completed_count ?? 0)
    } catch (e) {
      setApiError(e?.message ?? 'Could not load hired freelancers.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load({
      search: search || undefined,
      project_status: statusFilter || undefined,
      sort,
      page,
      page_size: 15,
    })
  }, [load, search, statusFilter, sort, page])

  // ── handlers ──────────────────────────────────────────────────────────────
  const submitSearch = (e) => { e.preventDefault(); setSearch(q); setPage(1) }

  const clearFilters = () => {
    setQ(''); setSearch(''); setStatusFilter(''); setSort('newest'); setPage(1)
  }

  const toggleStatus = (s) => { setStatusFilter(p => p === s ? '' : s); setPage(1) }

  const hasFilters = search || statusFilter || sort !== 'newest'

  return (
    <div className="space-y-6 animate-rise">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Hired Freelancers</h1>
          <p className="mt-1 text-sm text-muted">Manage the professionals working on your projects.</p>
        </div>
        <Button to="/client/freelancers" variant="outline" size="md">
          <Search className="h-4 w-4" /> Find More Freelancers
        </Button>
      </div>

      {/* Stats strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Hired"    value={totalHired}     icon={Users}       color="brand"  active={false}                            onClick={clearFilters} />
        <StatCard label="In Progress"    value={activeCount}    icon={TrendingUp}  color="amber"  active={statusFilter === 'in_progress'}   onClick={() => toggleStatus('in_progress')} />
        <StatCard label="Completed"      value={completedCount} icon={CheckCircle2} color="green"  active={statusFilter === 'completed'}     onClick={() => toggleStatus('completed')} />
        <StatCard label="All Proposals"  value={total}          icon={Star}        color="purple" active={false}                            onClick={clearFilters} />
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          <form onSubmit={submitSearch} className="flex min-w-0 flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search by freelancer name or project title…"
                className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <Button type="submit" size="sm">Search</Button>
          </form>

          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Filter by project status"
          >
            <option value="">All project statuses</option>
            {PROJECT_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>

          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Sort"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>

          {hasFilters && (
            <button type="button" onClick={clearFilters}
              className="flex items-center gap-1 rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium text-muted hover:border-bad hover:bg-red-50 hover:text-bad transition-colors">
              <X className="h-4 w-4" /> Clear
            </button>
          )}
        </div>

        {hasFilters && (
          <div className="mt-3 flex flex-wrap gap-2">
            {search && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                "{search}" <button onClick={() => { setQ(''); setSearch('') }}><X className="h-3 w-3" /></button>
              </span>
            )}
            {statusFilter && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                {PROJECT_STATUSES.find(s => s.value === statusFilter)?.label ?? statusFilter}
                <button onClick={() => setStatusFilter('')}><X className="h-3 w-3" /></button>
              </span>
            )}
          </div>
        )}
      </Card>

      {/* Grid */}
      {loading ? (
        <LoadingState label="Loading hired freelancers…" />
      ) : apiError ? (
        <ErrorState
          title="Could not load hired freelancers"
          text={apiError}
          onRetry={() => load({ search, project_status: statusFilter, sort, page })}
        />
      ) : (items ?? []).length === 0 ? (
        <EmptyState
          icon={Users}
          title="No hired freelancers yet"
          text={hasFilters
            ? 'No hired freelancers match your current filters.'
            : "You haven't accepted any proposals yet. Post a project and review proposals to get started."}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {hasFilters && <Button variant="outline" size="sm" onClick={clearFilters}>Clear Filters</Button>}
              <Button size="sm" to="/client/proposals">Review Proposals</Button>
            </div>
          }
        />
      ) : (
        <>
          <div className="text-sm text-muted">{total} hired freelancer{total !== 1 ? 's' : ''}</div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {(items ?? []).map(item => <HiredCard key={item.bid_id} item={item} />)}
          </div>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </>
      )}
    </div>
  )
}
