/**
 * Proposals Received — /client/proposals
 *
 * Lists all proposals submitted to the authenticated client's projects.
 * API: GET  /api/v1/bids/for-client  (ownership enforced server-side)
 *      PATCH /api/v1/bids/{id}/decision  (accept / reject)
 *
 * URL param:  ?project={id}  pre-filters to a specific project (linked from My Projects)
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Briefcase, CheckCircle2, Clock, FileText,
  Search, User, X, XCircle,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState,
  ErrorState, LoadingState, Modal, Pagination, cn, useToast,
} from '../../components/ui'
import { getProposalsForClient, decideOnProposal } from '../../services/bidsService'
import { getMyClientProjects } from '../../services/projectsService'
import { clearApiCache } from '../../services/api'

// ── constants ─────────────────────────────────────────────────────────────────

const BID_STATUSES = ['pending', 'accepted', 'rejected', 'withdrawn']

const STATUS_META = {
  pending:   { label: 'Pending',   bg: 'bg-amber-50  text-amber-700', dot: 'bg-amber-500'  },
  accepted:  { label: 'Accepted',  bg: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  rejected:  { label: 'Rejected',  bg: 'bg-red-50    text-red-600',   dot: 'bg-red-500'    },
  withdrawn: { label: 'Withdrawn', bg: 'bg-slate-100  text-slate-500', dot: 'bg-slate-400'  },
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
function fmtPKR(n) {
  if (n == null) return '—'
  return `PKR ${Number(n).toLocaleString('en-PK')}`
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, icon: Icon, active, onClick, color = 'brand' }) {
  const colors = {
    brand:  { active: 'bg-brand text-white border-brand',  idle: 'bg-white text-navy border-line hover:border-brand/40' },
    amber:  { active: 'bg-amber-500 text-white border-amber-500', idle: 'bg-white text-navy border-line hover:border-amber-400' },
    green:  { active: 'bg-emerald-600 text-white border-emerald-600', idle: 'bg-white text-navy border-line hover:border-emerald-400' },
    red:    { active: 'bg-red-500 text-white border-red-500', idle: 'bg-white text-navy border-line hover:border-red-400' },
  }
  const c = colors[color] ?? colors.brand
  return (
    <button type="button" onClick={onClick}
      className={cn('flex items-center gap-3 rounded-xl border p-4 text-left transition-all hover:shadow-md', active ? c.active : c.idle)}>
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', active ? 'bg-white/20' : 'bg-brand-pale text-brand')}>
        <Icon className={cn('h-5 w-5', active ? (color === 'brand' ? 'text-white' : 'text-white') : 'text-brand')} />
      </span>
      <div>
        <p className={cn('text-xs font-semibold', active ? 'opacity-80' : 'text-muted')}>{label}</p>
        <p className="text-2xl font-extrabold leading-tight">{value}</p>
      </div>
    </button>
  )
}

// ── Proposal card ─────────────────────────────────────────────────────────────

function ProposalCard({ bid, onDecide }) {
  const [expanded, setExpanded] = useState(false)
  const meta = STATUS_META[bid.status] ?? { label: bid.status, bg: 'bg-slate-100 text-slate-600' }
  const canDecide = bid.status === 'pending'
  const initials = (bid.freelancer_name || '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase()

  return (
    <Card className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {bid.freelancer_id ? (
              <Link
                to={`/client/freelancers/${bid.freelancer_id}`}
                className="font-bold text-navy hover:text-brand hover:underline"
              >
                {bid.freelancer_name ?? 'Freelancer'}
              </Link>
            ) : (
              <p className="font-bold text-navy">{bid.freelancer_name ?? 'Freelancer'}</p>
            )}
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', meta.bg)}>
              {meta.label}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            Proposal for <span className="font-semibold text-navy">{bid.project_title ?? bid.project_id}</span>
          </p>
        </div>
      </div>

      {/* Bid details */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-page px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Proposed Budget</p>
          <p className="mt-0.5 text-sm font-extrabold text-navy">{fmtPKR(bid.amount)}</p>
        </div>
        <div className="rounded-lg bg-page px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Delivery</p>
          <p className="mt-0.5 text-sm font-extrabold text-navy">{bid.delivery_days} day{bid.delivery_days !== 1 ? 's' : ''}</p>
        </div>
        <div className="rounded-lg bg-page px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Submitted</p>
          <p className="mt-0.5 text-sm font-extrabold text-navy">{fmtDate(bid.created_at)}</p>
        </div>
      </div>

      {/* Cover letter (expandable) */}
      <div>
        <p className={cn('text-sm text-muted leading-relaxed', !expanded && 'line-clamp-3')}>
          {bid.cover_letter}
        </p>
        {bid.cover_letter?.length > 180 && (
          <button
            type="button"
            onClick={() => setExpanded(e => !e)}
            className="mt-1 text-xs font-semibold text-brand hover:underline"
          >
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>

      {/* Client response (if decided) */}
      {bid.client_response && (
        <div className="rounded-lg border border-line bg-page px-3 py-2 text-xs text-muted">
          <span className="font-semibold text-navy">Your response: </span>{bid.client_response}
        </div>
      )}

      {/* Actions */}
      {(canDecide || bid.freelancer_id) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {canDecide && (
            <>
              <Button size="sm" onClick={() => onDecide(bid, 'accepted')}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Accept
              </Button>
              <Button size="sm" variant="danger" onClick={() => onDecide(bid, 'rejected')}>
                <XCircle className="h-3.5 w-3.5" /> Reject
              </Button>
            </>
          )}
          {bid.freelancer_id && (
            <Link
              to={`/client/freelancers/${bid.freelancer_id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy transition-colors hover:border-brand/40 hover:bg-page"
            >
              <User className="h-3.5 w-3.5" /> View Profile
            </Link>
          )}
        </div>
      )}
    </Card>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ProposalsReceived() {
  const toast  = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  // ── data ─────────────────────────────────────────────────────────────────
  const [proposals,  setProposals]  = useState(null)
  const [total,      setTotal]      = useState(0)
  const [pages,      setPages]      = useState(1)
  const [loading,    setLoading]    = useState(true)
  const [apiError,   setApiError]   = useState(null)
  const [projects,   setProjects]   = useState([])   // for the project filter dropdown

  // ── filters ───────────────────────────────────────────────────────────────
  const [q,             setQ]           = useState('')
  const [search,        setSearch]      = useState('')
  const [statusFilter,  setStatusFilter] = useState('')
  const [projectFilter, setProjectFilter] = useState(searchParams.get('project') || '')
  const [sort,          setSort]         = useState('newest')
  const [page,          setPage]         = useState(1)

  // ── decision dialog ───────────────────────────────────────────────────────
  const [decisionTarget,   setDecisionTarget]  = useState(null)  // { bid, action }
  const [responseText,     setResponseText]    = useState('')
  const [deciding,         setDeciding]        = useState(false)

  // ── sync URL project param → filter ──────────────────────────────────────
  useEffect(() => {
    const pid = searchParams.get('project')
    if (pid) setProjectFilter(pid)
  }, [searchParams])

  // ── load projects for filter dropdown ────────────────────────────────────
  useEffect(() => {
    getMyClientProjects({ page_size: 50 })
      .then(res => setProjects(res.items ?? []))
      .catch(() => {})
  }, [])

  // ── load proposals ────────────────────────────────────────────────────────
  const load = useCallback(async (params) => {
    setLoading(true)
    setApiError(null)
    try {
      const res = await getProposalsForClient(params)
      setProposals(res.items ?? [])
      setTotal(res.total ?? 0)
      setPages(res.pages ?? 1)
    } catch (e) {
      setApiError(e?.message ?? 'Could not load proposals')
      setProposals([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load({
      project_id: projectFilter || undefined,
      status: statusFilter || undefined,
      q: search || undefined,
      sort,
      page,
    })
  }, [load, projectFilter, statusFilter, search, sort, page])

  // ── derived stats ─────────────────────────────────────────────────────────
  const allItems = proposals ?? []
  const stats = useMemo(() => ({
    total:    total,
    pending:  allItems.filter(b => b.status === 'pending').length,
    accepted: allItems.filter(b => b.status === 'accepted').length,
    rejected: allItems.filter(b => b.status === 'rejected').length,
  }), [allItems, total])

  // ── decision handler ──────────────────────────────────────────────────────
  const openDecision = (bid, action) => {
    setDecisionTarget({ bid, action })
    setResponseText('')
  }

  const confirmDecision = async () => {
    if (!decisionTarget) return
    setDeciding(true)
    try {
      await decideOnProposal(decisionTarget.bid.id, {
        decision: decisionTarget.action,
        client_response: responseText.trim() || null,
      })
      clearApiCache()
      toast(`Proposal ${decisionTarget.action === 'accepted' ? 'accepted' : 'rejected'}.`)
      setDecisionTarget(null)
      load({
        project_id: projectFilter || undefined,
        status: statusFilter || undefined,
        q: search || undefined,
        sort,
        page,
      })
    } catch (e) {
      toast(e?.message ?? 'Action failed.', 'error')
    } finally {
      setDeciding(false)
    }
  }

  // ── search submit ─────────────────────────────────────────────────────────
  const submitSearch = (e) => { e.preventDefault(); setSearch(q); setPage(1) }

  const clearFilters = () => {
    setQ(''); setSearch(''); setStatusFilter(''); setProjectFilter(''); setSort('newest'); setPage(1)
    setSearchParams({})
  }

  const setProjectFilterAndParam = (pid) => {
    setProjectFilter(pid)
    setPage(1)
    if (pid) setSearchParams({ project: pid })
    else setSearchParams({})
  }

  const hasActiveFilters = search || statusFilter || projectFilter || sort !== 'newest'

  const toggleStatus = (s) => { setStatusFilter(p => p === s ? '' : s); setPage(1) }

  return (
    <div className="space-y-6 animate-rise">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">Proposals Received</h1>
          <p className="mt-1 text-sm text-muted">
            Review and respond to freelancer proposals on your posted projects.
          </p>
        </div>
        <Button to="/client/projects/post" variant="outline" size="md">
          <FileText className="h-4 w-4" /> Post a New Project
        </Button>
      </div>

      {/* Stats strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Proposals" value={total}         icon={Briefcase}    active={false}                       color="brand"  onClick={clearFilters} />
        <StatCard label="Pending"         value={stats.pending} icon={Clock}        active={statusFilter === 'pending'}  color="amber"  onClick={() => toggleStatus('pending')} />
        <StatCard label="Accepted"        value={stats.accepted} icon={CheckCircle2} active={statusFilter === 'accepted'} color="green"  onClick={() => toggleStatus('accepted')} />
        <StatCard label="Rejected"        value={stats.rejected} icon={XCircle}      active={statusFilter === 'rejected'} color="red"    onClick={() => toggleStatus('rejected')} />
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3">
          {/* Search */}
          <form onSubmit={submitSearch} className="flex min-w-0 flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Search by freelancer name…"
                className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
            </div>
            <Button type="submit" size="sm">Search</Button>
          </form>

          {/* Project filter */}
          <select
            value={projectFilter}
            onChange={e => setProjectFilterAndParam(e.target.value)}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Filter by project"
          >
            <option value="">All projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {BID_STATUSES.map(s => (
              <option key={s} value={s}>{STATUS_META[s]?.label ?? s}</option>
            ))}
          </select>

          {/* Sort */}
          <select
            value={sort}
            onChange={e => { setSort(e.target.value); setPage(1) }}
            className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            aria-label="Sort proposals"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>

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
                "{search}" <button onClick={() => { setQ(''); setSearch('') }}><X className="h-3 w-3" /></button>
              </span>
            )}
            {projectFilter && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                Project: {projects.find(p => p.id === projectFilter)?.title ?? projectFilter}
                <button onClick={() => setProjectFilterAndParam('')}><X className="h-3 w-3" /></button>
              </span>
            )}
            {statusFilter && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
                {STATUS_META[statusFilter]?.label ?? statusFilter}
                <button onClick={() => setStatusFilter('')}><X className="h-3 w-3" /></button>
              </span>
            )}
          </div>
        )}
      </Card>

      {/* Proposal grid */}
      {loading ? (
        <LoadingState label="Loading proposals…" />
      ) : apiError ? (
        <ErrorState
          title="Could not load proposals"
          text={apiError}
          onRetry={() => load({ project_id: projectFilter || undefined, status: statusFilter || undefined, q: search || undefined, sort, page })}
        />
      ) : allItems.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No proposals found"
          text={hasActiveFilters
            ? 'No proposals match your current filters.'
            : "You haven't received any proposals yet. Post a project to start receiving proposals from freelancers."}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {hasActiveFilters && <Button variant="outline" size="sm" onClick={clearFilters}>Clear Filters</Button>}
              <Button size="sm" to="/client/projects/post">Post a Project</Button>
            </div>
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-muted">
            <span>{total} proposal{total !== 1 ? 's' : ''}</span>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {allItems.map(b => (
              <ProposalCard key={b.id} bid={b} onDecide={openDecision} />
            ))}
          </div>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </>
      )}

      {/* Decision modal */}
      <Modal
        open={!!decisionTarget}
        onClose={() => setDecisionTarget(null)}
        title={decisionTarget?.action === 'accepted' ? 'Accept Proposal' : 'Reject Proposal'}
        footer={
          <>
            <Button variant="outline" onClick={() => setDecisionTarget(null)}>Cancel</Button>
            <Button
              variant={decisionTarget?.action === 'rejected' ? 'danger' : 'primary'}
              onClick={confirmDecision}
              loading={deciding}
            >
              {decisionTarget?.action === 'accepted' ? 'Accept Proposal' : 'Reject Proposal'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          {decisionTarget?.action === 'accepted'
            ? `Accept the proposal from ${decisionTarget?.bid?.freelancer_name ?? 'this freelancer'}? This will start the project and close it to new proposals.`
            : `Reject the proposal from ${decisionTarget?.bid?.freelancer_name ?? 'this freelancer'}? The freelancer will be notified.`
          }
        </p>
        <div className="mt-4">
          <label className="mb-1.5 block text-sm font-semibold text-navy">
            Response message <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            rows={3}
            value={responseText}
            onChange={e => setResponseText(e.target.value)}
            placeholder={decisionTarget?.action === 'accepted'
              ? 'e.g. Looking forward to working with you!'
              : 'e.g. We decided to go with another proposal.'}
            className="w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>
      </Modal>
    </div>
  )
}
