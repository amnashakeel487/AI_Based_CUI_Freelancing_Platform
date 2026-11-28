/**
 * Client Dashboard — /client/dashboard
 *
 * Data sources:
 *   - Greeting / name: live from AuthContext
 *   - Statistics, projects, proposals, activity: clearly-labeled demo data
 *     (no client-specific backend endpoints exist yet; structure matches future API shape)
 */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Briefcase, Calendar, CheckCircle2, Clock,
  FileText, MessageSquare, PlusCircle, Search, Star,
  TrendingUp, UserCheck, Users, Zap,
} from 'lucide-react'
import {
  Badge, Button, Card, DemoNotice, StatusBadge, cn,
} from '../../components/ui'
import { useAuth } from '../../context/AuthContext'

// ── Demo data ─────────────────────────────────────────────────────────────────
// Clearly labeled as demo. Replace with real API calls when client endpoints exist.

const DEMO_STATS = [
  { label: 'Total Projects',      value: '4',  icon: Briefcase,  tone: 'blue'   },
  { label: 'Active Projects',     value: '2',  icon: TrendingUp, tone: 'green'  },
  { label: 'Proposals Received',  value: '11', icon: FileText,   tone: 'orange' },
  { label: 'Hired Freelancers',   value: '3',  icon: UserCheck,  tone: 'purple' },
]

const DEMO_PROJECTS = [
  {
    id: 'p1', title: 'Society Event Registration Website',
    category: 'Web Development', budget: 'PKR 25,000–35,000',
    status: 'open', proposals: 5,
    deadline: '2026-11-30', postedDate: '2026-10-20',
  },
  {
    id: 'p2', title: 'Mobile App UI Redesign',
    category: 'UI/UX Design', budget: 'PKR 15,000–20,000',
    status: 'in progress', proposals: 4,
    deadline: '2026-12-15', postedDate: '2026-10-14',
  },
  {
    id: 'p3', title: 'Campus Promo Video Editing',
    category: 'Media', budget: 'PKR 12,000–18,000',
    status: 'completed', proposals: 2,
    deadline: '2026-10-10', postedDate: '2026-09-25',
  },
]

const DEMO_PROPOSALS = [
  {
    id: 'b1', freelancer: 'Ali Hassan', skills: ['React', 'Tailwind'],
    project: 'Society Event Registration Website',
    amount: 'PKR 28,000', date: '2026-10-22', status: 'pending',
  },
  {
    id: 'b2', freelancer: 'Sara Malik', skills: ['Figma', 'UI Design'],
    project: 'Mobile App UI Redesign',
    amount: 'PKR 17,500', date: '2026-10-21', status: 'accepted',
  },
  {
    id: 'b3', freelancer: 'Usman Khan', skills: ['Video Editing', 'After Effects'],
    project: 'Campus Promo Video Editing',
    amount: 'PKR 14,000', date: '2026-10-18', status: 'pending',
  },
]

const DEMO_ACTIVITY = [
  { icon: FileText,     text: 'New proposal received for "Society Event Registration Website"', time: '2 hours ago',    tone: 'blue'   },
  { icon: CheckCircle2, text: '"Campus Promo Video Editing" marked as completed',               time: '1 day ago',     tone: 'green'  },
  { icon: UserCheck,    text: 'Sara Malik hired for "Mobile App UI Redesign"',                  time: '3 days ago',    tone: 'green'  },
  { icon: FileText,     text: 'Work submitted for review on "Mobile App UI Redesign"',          time: '4 days ago',    tone: 'orange' },
  { icon: MessageSquare,text: 'New message from Ali Hassan',                                    time: '5 days ago',    tone: 'blue'   },
]

const QUICK_ACTIONS = [
  { icon: PlusCircle,   label: 'Post a Project',      to: '/client/projects/post', desc: 'Create a new project listing' },
  { icon: Search,       label: 'Find Freelancers',     to: '/client/projects',      desc: 'Browse available talent' },
  { icon: FileText,     label: 'Review Proposals',     to: '/client/proposals',     desc: 'See all received proposals' },
  { icon: MessageSquare,label: 'Open Messages',        to: '/client/messages',      desc: 'Chat with your freelancers' },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmt(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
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

  return (
    <div className="space-y-8 animate-rise">
      <DemoNotice>
        Dashboard statistics, projects, proposals and activity use demo data.
        Real data will appear once client project-management endpoints are built.
      </DemoNotice>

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
          <Button to="/client/projects" size="md" variant="outline">
            <Search className="h-4 w-4" /> Find Freelancers
          </Button>
        </div>
      </div>

      {/* ── Statistics ─────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {DEMO_STATS.map((s) => <StatBlock key={s.label} {...s} />)}
      </div>

      {/* ── Main content grid ──────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* Left col — projects + proposals */}
        <div className="space-y-6 lg:col-span-2">

          {/* Recent Projects */}
          <Card className="overflow-hidden p-5">
            <SectionHead title="My Recent Projects" to="/client/projects" />
            <div className="space-y-3">
              {DEMO_PROJECTS.map((p) => (
                <div key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-page px-4 py-3 transition-colors hover:border-brand/40">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy">{p.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">
                        {p.category}
                      </span>
                      <span>{p.budget}</span>
                      <span className="flex items-center gap-0.5">
                        <FileText className="h-3 w-3" />{p.proposals} proposals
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
                    <Button size="sm" variant="outline" to={`/client/projects/${p.id}`}>
                      View
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-line pt-4 text-center">
              <Button variant="ghost" size="sm" to="/client/projects">
                View All Projects <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>

          {/* Recent Proposals */}
          <Card className="overflow-hidden p-5">
            <SectionHead title="Recent Proposals" to="/client/proposals" />
            <div className="space-y-3">
              {DEMO_PROPOSALS.map((b) => (
                <div key={b.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-line bg-page px-4 py-3 transition-colors hover:border-brand/40">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                        {b.freelancer.charAt(0)}
                      </span>
                      <p className="font-semibold text-navy">{b.freelancer}</p>
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      <span className="font-medium text-navy">{b.project}</span>
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {b.skills.map(s => (
                        <span key={s} className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">{s}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={b.status} />
                    <p className="text-sm font-extrabold text-navy">{b.amount}</p>
                    <p className="text-[11px] text-muted">{fmt(b.date)}</p>
                    <Button size="sm" variant="outline" to={`/client/proposals/${b.id}`}>View</Button>
                  </div>
                </div>
              ))}
            </div>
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
            <ol className="space-y-4">
              {DEMO_ACTIVITY.map((a, i) => {
                const Icon = a.icon
                const toneMap = {
                  blue:   'bg-brand-pale text-brand',
                  green:  'bg-emerald-50 text-emerald-600',
                  orange: 'bg-amber-50 text-amber-600',
                }
                return (
                  <li key={i} className="relative flex gap-3">
                    {/* timeline line */}
                    {i < DEMO_ACTIVITY.length - 1 && (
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
