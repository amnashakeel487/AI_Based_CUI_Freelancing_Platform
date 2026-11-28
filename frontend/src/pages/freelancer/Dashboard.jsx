import { Link } from 'react-router-dom'
import {
  ArrowRight, Briefcase, Calendar, CheckCircle2, Clock,
  FileText, FolderKanban, MessageSquare, Plus, Search,
  Sparkles, Star, User, Wrench,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, LoadingState,
  Progress, StatCard, StatusBadge, cn,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { getProfileCompletion } from '../../services/profileService'
import { getMyContracts } from '../../services/contractsService'
import { getMyBids } from '../../services/bidsService'
import { getRecommendations } from '../../services/projectsService'
import { getReviewSummary } from '../../services/reviewsService'
import { formatDate, formatPKR } from '../../data/mock'

// ── safe service wrappers (never throw) ──────────────────────────────────────
const safeGetContracts  = () => getMyContracts().catch(() => [])
const safeGetBids       = () => getMyBids('pending').catch(() => [])
const safeGetRecs       = () => getRecommendations({ sort: 'match' }).catch(() => [])
const safeGetReviews    = () => getReviewSummary().catch(() => null)
const safeGetCompletion = () => getProfileCompletion().catch(() => null)

// ── small helpers ─────────────────────────────────────────────────────────────
function daysUntil(dateStr) {
  if (!dateStr) return null
  const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24))
  return diff
}

function SectionHeader({ title, to, label = 'View all' }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-base font-bold text-navy">{title}</h2>
      {to && (
        <Link to={to} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
          {label} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  )
}

// ── Recommended project card ──────────────────────────────────────────────────
function RecCard({ p }) {
  const skills = Array.isArray(p.skills) ? p.skills.slice(0, 3) : []
  const matchPct = p.match_percent ?? 0
  const matchColor = matchPct >= 70 ? 'text-ok' : matchPct >= 40 ? 'text-warn' : 'text-muted'

  return (
    <div className="group flex flex-col gap-3 rounded-xl border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            to={`/freelancer/projects/${p.id}`}
            className="line-clamp-1 font-bold text-navy hover:text-brand transition-colors"
          >
            {p.title}
          </Link>
          <p className="mt-0.5 text-xs text-muted">{p.client_name || 'CUI Client'} · {p.category}</p>
        </div>
        <span className={cn('shrink-0 text-sm font-extrabold', matchColor)}>
          {matchPct}%
        </span>
      </div>

      {p.description && (
        <p className="line-clamp-2 text-sm text-muted">{p.description}</p>
      )}

      {skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {skills.map(s => (
            <Badge key={s} tone="blue">{s}</Badge>
          ))}
          {(p.skills?.length ?? 0) > 3 && (
            <span className="text-xs text-muted self-center">+{p.skills.length - 3} more</span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-line pt-3">
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="font-semibold text-navy">{formatPKR(p.budget)}</span>
          {p.deadline && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />{formatDate(p.deadline)}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" to={`/freelancer/projects/${p.id}`}>Details</Button>
          <Button size="sm" to={`/freelancer/projects/${p.id}/apply`}>Apply</Button>
        </div>
      </div>
    </div>
  )
}

// ── Activity row ──────────────────────────────────────────────────────────────
function ActivityRow({ icon: Icon, iconClass, title, sub, to }) {
  const inner = (
    <div className="flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-page">
      <span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full', iconClass)}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy truncate">{title}</p>
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
    </div>
  )
  return to ? <Link to={to}>{inner}</Link> : inner
}

// ── Quick action button ───────────────────────────────────────────────────────
function QuickAction({ icon: Icon, label, to, onClick }) {
  const cls = 'flex items-center gap-2.5 rounded-lg border border-line bg-white px-3 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-brand hover:bg-brand-pale hover:text-brand w-full text-left'
  const inner = <><Icon className="h-4 w-4 shrink-0" />{label}</>
  return to
    ? <Link to={to} className={cls}>{inner}</Link>
    : <button onClick={onClick} className={cls}>{inner}</button>
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { user } = useAuth()
  const firstName = user?.full_name?.split(' ')[0] ?? 'there'

  const { data: completion, loading: loadingCompletion } = useAsync(safeGetCompletion)
  const { data: contracts = [], loading: loadingContracts } = useAsync(safeGetContracts)
  const { data: pendingBids = [] }                          = useAsync(safeGetBids)
  const { data: recs = [], loading: loadingRecs }           = useAsync(safeGetRecs)
  const { data: reviewSummary }                             = useAsync(safeGetReviews)

  const completionPct  = completion?.completion ?? user?.profile_completion ?? 0
  const missingFields  = completion?.missing_fields ?? []
  const activeCount    = Array.isArray(contracts)   ? contracts.length   : 0
  const pendingCount   = Array.isArray(pendingBids) ? pendingBids.length : 0
  const completedCount = reviewSummary?.total_reviews ?? 0
  const avgRating      = reviewSummary?.avg_rating != null
    ? Number(reviewSummary.avg_rating).toFixed(1)
    : (user?.avg_rating ?? '—')

  const safeContracts = Array.isArray(contracts) ? contracts : []
  const safeRecs      = Array.isArray(recs) ? recs.slice(0, 4) : []

  const upcoming = safeContracts
    .filter(c => c?.deadline)
    .sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''))
    .slice(0, 5)

  // Build activity from active contracts
  const activity = safeContracts.slice(0, 5).map(c => ({
    id: c.project_id,
    title: c.title,
    sub: `${c.status === 'in_progress' ? 'In progress' : 'Submitted for review'} · ${c.milestones_done ?? 0}/${c.milestones_total ?? 0} milestones`,
    to: `/freelancer/active/${c.project_id}`,
    status: c.status,
  }))

  return (
    <div className="animate-rise space-y-6">

      {/* ── Welcome header ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">
            Welcome back, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-muted">
            Here's an overview of your freelancing activity.
          </p>
        </div>
        <Button to="/freelancer/projects" size="md">
          <Search className="h-4 w-4" /> Browse Projects
        </Button>
      </div>

      {/* ── Stats row ──────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Briefcase}    label="Active projects"    value={activeCount}    note="Currently in progress" />
        <StatCard icon={FileText}     label="Pending proposals"  value={pendingCount}   note="Awaiting client response" />
        <StatCard icon={CheckCircle2} label="Completed projects" value={completedCount} note="All time" />
        <StatCard icon={Star}         label="Average rating"     value={avgRating}      note="Based on client reviews" />
      </div>

      {/* ── Main two-column grid ───────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* LEFT COLUMN ─ 2/3 width */}
        <div className="space-y-6 lg:col-span-2">

          {/* Recommended projects */}
          <section>
            <SectionHeader
              title="AI Recommended Projects"
              to="/freelancer/recommendations"
            />
            {loadingRecs ? (
              <Card className="p-6"><LoadingState label="Finding best matches…" /></Card>
            ) : safeRecs.length === 0 ? (
              <Card className="p-6">
                <EmptyState
                  icon={Sparkles}
                  title="No recommendations yet"
                  text="Complete your skills and profile to receive relevant project recommendations."
                  action={<Button to="/freelancer/skills" size="sm"><Wrench className="h-4 w-4" />Add Skills</Button>}
                />
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {safeRecs.map(p => p?.id && <RecCard key={p.id} p={p} />)}
              </div>
            )}
          </section>

          {/* Recent activity */}
          <section>
            <SectionHeader title="Recent Activity" to="/freelancer/active" label="View projects" />
            <Card className="divide-y divide-line overflow-hidden p-2">
              {loadingContracts ? (
                <div className="p-4"><LoadingState label="Loading activity…" /></div>
              ) : activity.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm font-semibold text-navy">No activity yet</p>
                  <p className="mt-1 text-xs text-muted">
                    Once a client hires you, your project activity will appear here.
                  </p>
                  <Button to="/freelancer/projects" size="sm" variant="outline" className="mt-3">
                    Browse Projects
                  </Button>
                </div>
              ) : (
                activity.map(a => (
                  <ActivityRow
                    key={a.id}
                    icon={a.status === 'in_progress' ? Briefcase : CheckCircle2}
                    iconClass={a.status === 'in_progress'
                      ? 'bg-brand-pale text-brand'
                      : 'bg-emerald-50 text-ok'}
                    title={a.title}
                    sub={a.sub}
                    to={a.to}
                  />
                ))
              )}
            </Card>
          </section>

        </div>

        {/* RIGHT COLUMN ─ 1/3 width */}
        <div className="space-y-6">

          {/* Profile completion */}
          <Card className="overflow-hidden p-0">
            <div className="bg-navy px-5 py-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">Profile completion</span>
                <span className="text-lg font-extrabold text-white">{completionPct}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${completionPct}%` }}
                  role="progressbar"
                  aria-valuenow={completionPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
            </div>
            <div className="p-5">
              {loadingCompletion ? (
                <LoadingState label="Calculating…" />
              ) : missingFields.length > 0 ? (
                <>
                  <p className="mb-2 text-xs font-semibold text-muted uppercase tracking-wide">
                    Still needed
                  </p>
                  <ul className="mb-4 space-y-1">
                    {missingFields.slice(0, 4).map(f => (
                      <li key={f} className="flex items-center gap-2 text-xs text-muted">
                        <span className="h-1.5 w-1.5 rounded-full bg-warn shrink-0" />
                        {f.replace(/_/g, ' ')}
                      </li>
                    ))}
                  </ul>
                </>
              ) : completionPct === 100 ? (
                <p className="mb-4 flex items-center gap-1.5 text-sm text-ok font-semibold">
                  <CheckCircle2 className="h-4 w-4" /> Profile is complete
                </p>
              ) : null}
              <Button to="/freelancer/profile/edit" variant="outline" size="sm" className="w-full">
                <User className="h-4 w-4" /> Complete Profile
              </Button>
            </div>
          </Card>

          {/* Upcoming deadlines */}
          <Card className="p-5">
            <SectionHeader title="Upcoming Deadlines" to="/freelancer/active" label="All projects" />
            {upcoming.length === 0 ? (
              <p className="rounded-lg bg-page px-3 py-4 text-center text-sm text-muted">
                No upcoming deadlines.
              </p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map(c => {
                  const days = daysUntil(c.deadline)
                  const urgent = days !== null && days <= 3
                  return (
                    <li key={c.project_id}>
                      <Link
                        to={`/freelancer/active/${c.project_id}`}
                        className="group flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-page"
                      >
                        <span className={cn(
                          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                          urgent ? 'bg-red-50 text-bad' : 'bg-amber-50 text-warn'
                        )}>
                          <Clock className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-navy group-hover:text-brand transition-colors">
                            {c.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span className="text-xs text-muted">{formatDate(c.deadline)}</span>
                            {days !== null && (
                              <span className={cn(
                                'text-xs font-semibold',
                                urgent ? 'text-bad' : 'text-warn'
                              )}>
                                {days <= 0 ? 'Overdue' : `${days}d left`}
                              </span>
                            )}
                          </div>
                        </div>
                        <StatusBadge status={c.status} />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          {/* Quick actions */}
          <Card className="p-5">
            <h2 className="mb-3 text-base font-bold text-navy">Quick Actions</h2>
            <div className="space-y-2">
              <QuickAction icon={Search}       label="Browse Projects"       to="/freelancer/projects" />
              <QuickAction icon={User}         label="Update Profile"        to="/freelancer/profile/edit" />
              <QuickAction icon={Plus}         label="Add Portfolio Project" to="/freelancer/portfolio" />
              <QuickAction icon={Wrench}       label="Update Skills"         to="/freelancer/skills" />
              <QuickAction icon={MessageSquare} label="Open Messages"        to="/freelancer/messages" />
            </div>
          </Card>

        </div>
      </div>
    </div>
  )
}
