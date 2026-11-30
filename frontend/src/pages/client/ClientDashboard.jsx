/**
 * Client Dashboard — /client/dashboard
 *
 * Loads live data from:
 *   - AuthContext (user name)
 *   - GET /projects/mine (projects + counts)
 *   - GET /bids/for-client (proposals received)
 *   - GET /client/hired-freelancers/ (hired freelancers count)
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Briefcase, Calendar, Clock,
  FileText, MessageSquare, PlusCircle, Search,
  TrendingUp, UserCheck,
} from 'lucide-react'
import {
  Button, Card, StatusBadge, cn,
} from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { getMyClientProjects } from '../../services/projectsService'
import { getHiredFreelancers, getProposalsForClient } from '../../services/bidsService'

const QUICK_ACTIONS = [
  { icon: PlusCircle,   label: 'Post a Project',   to: '/client/projects/post', desc: 'Create a new project listing' },
  { icon: Search,       label: 'Find Freelancers', to: '/client/freelancers',   desc: 'Browse available talent' },
  { icon: FileText,     label: 'Review Proposals', to: '/client/proposals',     desc: 'See all received proposals' },
  { icon: MessageSquare,label: 'Open Messages',    to: '/client/messages',      desc: 'Chat with your freelancers' },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmt(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatBudget(p) {
  const min = p.budget_min
  const max = p.budget
  if (min && max && min !== max) {
    return `PKR ${Number(min).toLocaleString('en-PK')}–${Number(max).toLocaleString('en-PK')}`
  }
  if (max) return `PKR ${Number(max).toLocaleString('en-PK')}`
  return 'Budget TBD'
}

function StatBlock({ label, value, icon: Icon, tone }) {
  const tones = {
    blue:   'bg-brand-pale text-brand',
    green:  'bg-emerald-50  text-emerald-600',
    orange: 'bg-amber-50    text-amber-600',
    purple: 'bg-violet-50   text-violet-600',
  }
  return (
    <Card className="flex items-center gap-4 p-5">
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', tones[tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-xs font-semibold text-muted">{label}</p>
        <p className="text-2xl font-extrabold text-navy">{value}</p>
      </div>
    </Card>
  )
}

function SectionHead({ title, to, label = 'View all' }) {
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

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ClientDashboard() {
  const { user } = useAuth()
  const firstName = useMemo(() => user?.full_name?.split(' ')[0] ?? 'there', [user])
  const greeting  = useMemo(() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }, [])

  const [loading, setLoading]     = useState(true)
  const [projects, setProjects]   = useState([])
  const [totalProjects, setTotalProjects] = useState(0)
  const [proposals, setProposals] = useState([])
  const [totalProposals, setTotalProposals] = useState(0)
  const [totalHired, setTotalHired] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)

    Promise.allSettled([
      getMyClientProjects({ page_size: 50 }),
      getProposalsForClient({ page_size: 50 }),
      getHiredFreelancers({ page_size: 50 }),
    ]).then(([projRes, propRes, hiredRes]) => {
      if (!active) return

      if (projRes.status === 'fulfilled' && projRes.value) {
        const items = projRes.value.items || []
        setProjects(items)
        setTotalProjects(projRes.value.total ?? items.length)
      }
      if (propRes.status === 'fulfilled' && propRes.value) {
        const items = propRes.value.items || []
        setProposals(items)
        setTotalProposals(propRes.value.total ?? items.length)
      }
      if (hiredRes.status === 'fulfilled' && hiredRes.value) {
        const items = hiredRes.value.items || []
        setTotalHired(hiredRes.value.total ?? items.length)
      }
    }).finally(() => {
      if (active) setLoading(false)
    })

    return () => { active = false }
  }, [])

  const activeProjectsCount = useMemo(
    () => projects.filter((p) => ['open', 'in_progress', 'in progress', 'submitted'].includes(p.status)).length,
    [projects]
  )

  const stats = [
    { label: 'Total Projects',     value: loading ? '—' : String(totalProjects),       icon: Briefcase,  tone: 'blue'   },
    { label: 'Active Projects',    value: loading ? '—' : String(activeProjectsCount), icon: TrendingUp, tone: 'green'  },
    { label: 'Proposals Received', value: loading ? '—' : String(totalProposals),      icon: FileText,   tone: 'orange' },
    { label: 'Hired Freelancers',  value: loading ? '—' : String(totalHired),          icon: UserCheck,  tone: 'purple' },
  ]

  const recentProjects  = projects.slice(0, 3)
  const recentProposals = proposals.slice(0, 3)

  const recentActivity = useMemo(() => {
    const events = []
    for (const b of proposals.slice(0, 3)) {
      events.push({
        icon: b.status === 'accepted' ? UserCheck : FileText,
        text: b.status === 'accepted'
          ? `${b.freelancer_name || 'Freelancer'} hired for "${b.project_title || 'Project'}"`
          : `Proposal from ${b.freelancer_name || 'Freelancer'} for "${b.project_title || 'Project'}"`,
        time: fmt(b.created_at),
        tone: b.status === 'accepted' ? 'green' : 'blue',
      })
    }
    for (const p of projects.slice(0, 2)) {
      events.push({
        icon: Briefcase,
        text: `Project "${p.title}" (${p.status})`,
        time: p.deadline ? `Due ${fmt(p.deadline)}` : 'Open listing',
        tone: p.status === 'completed' ? 'green' : 'orange',
      })
    }
    return events.slice(0, 5)
  }, [proposals, projects])

  return (
    <div className="space-y-8 animate-rise">

      {/* ── Welcome header ─────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">
            {greeting}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-muted">
            Manage your projects and find the right talent for your work.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button to="/client/projects/post" size="md">
            <PlusCircle className="h-4 w-4" /> Post a Project
          </Button>
          <Button to="/client/freelancers" size="md" variant="outline">
            <Search className="h-4 w-4" /> Find Freelancers
          </Button>
        </div>
      </div>

      {/* ── Statistics ─────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => <StatBlock key={s.label} {...s} />)}
      </div>

      {/* ── Main content grid ──────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* Left col — projects + proposals */}
        <div className="space-y-6 lg:col-span-2">

          {/* Recent Projects */}
          <Card className="overflow-hidden p-5">
            <SectionHead title="My Recent Projects" to="/client/projects" />
            {loading ? (
              <div className="space-y-3">
                {[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
              </div>
            ) : recentProjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-page px-4 py-8 text-center">
                <p className="text-sm font-semibold text-navy">No projects posted yet</p>
                <p className="mt-1 text-xs text-muted">Post your first project to start receiving proposals from CUI freelancers.</p>
                <Button to="/client/projects/post" size="sm" className="mt-3">
                  <PlusCircle className="h-3.5 w-3.5" /> Post a Project
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentProjects.map((p) => (
                  <div key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-page px-4 py-3 transition-colors hover:border-brand/40">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy">{p.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                        {p.category && (
                          <span className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">
                            {p.category}
                          </span>
                        )}
                        <span>{formatBudget(p)}</span>
                        <span className="flex items-center gap-0.5">
                          <FileText className="h-3 w-3" />{p.proposal_count ?? 0} proposals
                        </span>
                        {p.deadline && (
                          <span className="flex items-center gap-0.5">
                            <Calendar className="h-3 w-3" />{fmt(p.deadline)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={p.status} />
                      <Button
                        size="sm"
                        variant="outline"
                        to={['in_progress', 'submitted'].includes(p.status) ? `/client/projects/${p.id}/workspace` : '/client/projects'}
                      >
                        View
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 border-t border-line pt-4 text-center">
              <Button variant="ghost" size="sm" to="/client/projects">
                View All Projects <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>

          {/* Recent Proposals */}
          <Card className="overflow-hidden p-5">
            <SectionHead title="Recent Proposals" to="/client/proposals" />
            {loading ? (
              <div className="space-y-3">
                {[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
              </div>
            ) : recentProposals.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-page px-4 py-8 text-center">
                <p className="text-sm font-semibold text-navy">No proposals received yet</p>
                <p className="mt-1 text-xs text-muted">Proposals from freelancers on your projects will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentProposals.map((b) => (
                  <div key={b.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-page px-4 py-3 transition-colors hover:border-brand/40">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                          {(b.freelancer_name || 'F').charAt(0).toUpperCase()}
                        </span>
                        <p className="font-semibold text-navy">{b.freelancer_name || 'Freelancer'}</p>
                      </div>
                      <p className="mt-1.5 text-xs text-muted">
                        <span className="font-medium text-navy">{b.project_title || 'Project'}</span>
                      </p>
                      {Array.isArray(b.freelancer_skills) && b.freelancer_skills.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {b.freelancer_skills.slice(0, 4).map((s) => (
                            <span key={s} className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">{s}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge status={b.status} />
                      <p className="text-sm font-extrabold text-navy">
                        PKR {Number(b.amount || 0).toLocaleString('en-PK')}
                      </p>
                      <p className="text-[11px] text-muted">{fmt(b.created_at)}</p>
                      <Button size="sm" variant="outline" to="/client/proposals">View</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 border-t border-line pt-4 text-center">
              <Button variant="ghost" size="sm" to="/client/proposals">
                View All Proposals <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        </div>

        {/* Right col — activity + quick actions */}
        <div className="space-y-6">

          {/* Recent Activity */}
          <Card className="p-5">
            <SectionHead title="Recent Activity" />
            {loading ? (
              <div className="space-y-3">
                {[0, 1].map((i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />)}
              </div>
            ) : recentActivity.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted">No recent activity yet.</p>
            ) : (
              <ol className="space-y-4">
                {recentActivity.map((a, i) => {
                  const Icon = a.icon
                  const toneMap = {
                    blue:   'bg-brand-pale text-brand',
                    green:  'bg-emerald-50 text-emerald-600',
                    orange: 'bg-amber-50 text-amber-600',
                  }
                  return (
                    <li key={i} className="relative flex gap-3">
                      {i < recentActivity.length - 1 && (
                        <span className="absolute left-4 top-8 h-full w-px bg-line" aria-hidden />
                      )}
                      <span className={cn(
                        'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                        toneMap[a.tone]
                      )}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 pt-0.5">
                        <p className="text-sm text-navy">{a.text}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                          <Clock className="h-3 w-3" />{a.time}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </Card>

          {/* Quick Actions */}
          <Card className="p-5">
            <h2 className="mb-4 text-base font-bold text-navy">Quick Actions</h2>
            <div className="space-y-2">
              {QUICK_ACTIONS.map((q) => {
                const Icon = q.icon
                return (
                  <Link
                    key={q.to}
                    to={q.to}
                    className="group flex items-center gap-3 rounded-xl border border-line bg-page p-3 transition-all hover:border-brand/40 hover:bg-brand-pale/40"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-navy group-hover:text-brand">{q.label}</p>
                      <p className="text-xs text-muted">{q.desc}</p>
                    </div>
                    <ArrowRight className="ml-auto h-4 w-4 text-muted transition-colors group-hover:text-brand" />
                  </Link>
                )
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
