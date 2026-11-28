import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, Bell, BookOpen, Briefcase, ChevronDown, CreditCard,
  FileText, LifeBuoy, Lock, Rocket, Search, Shield, Star, User, Wrench,
} from 'lucide-react'
import {
  Badge, Button, Card, cn, useToast,
} from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { isEmail } from '../../utils/validate'

/* ─── FAQ data: 6 categories, per spec ─────────────────────────────────────── */

const CATEGORIES = [
  { id: 'getting-started', label: 'Getting Started', icon: Rocket, desc: 'Account, profile, skills, and portfolio basics' },
  { id: 'finding-projects', label: 'Finding Projects', icon: Search, desc: 'Browsing, AI recommendations, and applying' },
  { id: 'proposals',        label: 'Proposals',        icon: FileText, desc: 'Creating, tracking, and withdrawing proposals' },
  { id: 'projects',         label: 'Managing Projects', icon: Briefcase, desc: 'Active work, progress, submissions, revisions' },
  { id: 'payments',         label: 'Payments & Earnings', icon: CreditCard, desc: 'Earnings, payment statuses, withdrawals' },
  { id: 'account',          label: 'Account & Security', icon: Shield, desc: 'Password, personal info, and preferences' },
]

const FAQS = [
  // Getting Started
  { cat: 'getting-started', q: 'How do I create a freelancer account?', a: 'Click "Get Started" on the landing page and choose "Continue as Freelancer". Register with a COMSATS-family email address (comsats.edu.pk, cuilahore.edu.pk, cuivehari.edu.pk, or cuiatd.edu.pk), fill in your details, and complete the short onboarding wizard. An admin reviews new accounts, usually within 1–2 business days.' },
  { cat: 'getting-started', q: 'How can I complete my freelancer profile?', a: 'Go to the Profile page from your sidebar. Add your professional headline, bio, education, and hourly rate. A complete profile builds trust with clients and improves your AI match score. You can update it at any time.' },
  { cat: 'getting-started', q: 'Why should I add skills and portfolio projects?', a: 'Skills drive the AI recommendation engine — projects are matched against the skills and proficiency levels you add on the Skills page. Portfolio projects let clients see proof of your past work, which significantly increases your chances of being shortlisted.' },
  // Finding Projects
  { cat: 'finding-projects', q: 'How can I find projects that match my skills?', a: 'Open "Browse Projects" from the sidebar. You can filter by category, budget, and skill, or use a keyword search. Projects most relevant to your profile also appear under "AI Recommendations".' },
  { cat: 'finding-projects', q: 'How do AI project recommendations work?', a: 'The recommendation engine compares each project\'s required skills with your skill set, proficiency levels, and past activity, then scores the overlap. The higher the match score, the closer the project is to your strengths. It is currently rule-based; smarter models are planned.' },
  { cat: 'finding-projects', q: 'Can I apply to multiple projects?', a: 'Yes. You can submit proposals to several open projects at once. Keep each proposal tailored to the specific project — generic proposals are far less likely to be accepted.' },
  // Proposals
  { cat: 'proposals', q: 'Where can I see my submitted proposals?', a: 'Open "My Proposals" in the sidebar. Every proposal you have submitted is listed there with its current status, bid amount, and cover letter.' },
  { cat: 'proposals', q: 'Can I edit or withdraw a proposal?', a: 'You can edit a proposal while it is still pending — open it from My Proposals and use the edit action. Once a client has accepted or rejected it, or you withdraw it, the proposal can no longer be changed.' },
  { cat: 'proposals', q: 'What do proposal statuses mean?', a: 'Pending means the client has not decided yet. Accepted means you won the project — check Active Projects to start work. Rejected means the client chose another freelancer. Withdrawn means you pulled out before a decision.' },
  // Managing Projects
  { cat: 'projects', q: 'Where can I see my active projects?', a: 'Open "Active Projects" from the sidebar. Each project shows its milestones, deadlines, current status, and client, with a workspace for progress updates and file submissions.' },
  { cat: 'projects', q: 'How do I update project progress?', a: 'Inside an active project\'s workspace, post progress updates as you complete work. Milestones show their current state (in progress, in review, or completed) so both you and the client stay aligned.' },
  { cat: 'projects', q: 'How do I submit work for client review?', a: 'Open the project workspace, attach the deliverable files, and submit the milestone for review. The client is notified and can either approve the milestone or request revisions.' },
  { cat: 'projects', q: 'What happens if a client requests revisions?', a: 'The milestone returns to "in progress" with the client\'s revision notes. Make the requested changes and resubmit. If a disagreement cannot be resolved, you can raise a dispute from the workspace for admin review.' },
  // Payments
  { cat: 'payments', q: 'Where can I see my earnings?', a: 'Open "Earnings" in the sidebar. It shows your total released earnings, funds currently held in escrow, refunds, and the full list of transactions. Note: figures on these screens are demo data until payment integration is complete.' },
  { cat: 'payments', q: 'What do pending and completed payments mean?', a: 'Pending (held) means the client has funded escrow but the money is not yet released to you — usually it is tied to a milestone awaiting approval. Completed (released) means the funds have been released and count toward your withdrawable balance. Refunded means the money went back to the client.' },
  { cat: 'payments', q: 'How can I request a withdrawal?', a: 'On the Earnings page, use "Request Withdrawal" once your released balance meets the minimum. Withdrawal requests are demo-only at this stage — no real bank or wallet transfer happens until payment integration is complete.' },
  // Account & Security
  { cat: 'account', q: 'How can I change my password?', a: 'Go to Account Settings → Account Security → Change Password. Enter your current password, then the new one (at least 8 characters with a letter and a number) and confirm it.' },
  { cat: 'account', q: 'How can I update my personal information?', a: 'Go to Account Settings → Personal Information. You can edit your name, phone, country, city, and professional headline. Your email address is managed by the authentication service and cannot be changed here.' },
  { cat: 'account', q: 'How can I manage notification preferences?', a: 'Go to Account Settings → Notifications. Toggle email notifications, new messages, proposal updates, project updates, payment updates, deadline reminders, and platform announcements on or off.' },
]

/* ─── Demo support requests (clearly labeled demo) ──────────────────────────── */

const DEMO_TICKETS = [
  { id: 'TCK-1001', subject: 'Cannot upload portfolio image',  date: '2026-10-12', category: 'Technical Issue',     status: 'Resolved' },
  { id: 'TCK-1004', subject: 'Proposal status not updating',   date: '2026-10-15', category: 'Proposal Problem',   status: 'In Progress' },
  { id: 'TCK-1007', subject: 'Earnings total looks incorrect', date: '2026-10-16', category: 'Payment Problem',    status: 'Open' },
]

const ISSUE_CATEGORIES = [
  'Account Problem', 'Project Problem', 'Proposal Problem',
  'Payment Problem', 'Technical Issue', 'Other',
]

const RESOURCES = [
  { to: '/freelancer/profile',     label: 'Complete Your Profile', icon: User },
  { to: '/freelancer/skills',       label: 'Manage Your Skills',   icon: Wrench },
  { to: '/freelancer/projects',     label: 'Browse Projects',      icon: Search },
  { to: '/freelancer/proposals',    label: 'Track Proposals',      icon: FileText },
  { to: '/freelancer/active',       label: 'View Active Projects', icon: Briefcase },
  { to: '/freelancer/settings',     label: 'Account Settings',     icon: Lock },
]

const statusTone = { Open: 'warning', 'In Progress': 'blue', Resolved: 'success' }

/* ─── Page ──────────────────────────────────────────────────────────────────── */

export default function Help() {
  const toast = useToast()
  const { user } = useAuth()

  const [query, setQuery]     = useState('')
  const [search, setSearch]   = useState('')
  const [cat, setCat]         = useState(null)          // selected category filter
  const [open, setOpen]       = useState(null)          // open FAQ index

  const [form, setForm] = useState({ name: '', email: '', category: '', subject: '', message: '' })
  const [err, setErr]   = useState({})

  const [tickets, setTickets] = useState(DEMO_TICKETS)

  /* Filtered FAQs: search matches question OR answer; plus category filter */
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return FAQS.filter(f => {
      if (cat && f.cat !== cat) return false
      if (!q) return true
      return f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    })
  }, [search, cat])

  const catLabel = id => CATEGORIES.find(c => c.id === id)?.label || ''

  const grouped = useMemo(() => {
    const map = {}
    filtered.forEach(f => { (map[f.cat] ??= []).push(f) })
    return map
  }, [filtered])

  /* Search + category card handlers */
  const runSearch = (e) => { e.preventDefault(); setSearch(query); setCat(null) }
  const pickCategory = (id) => {
    if (cat === id) { setCat(null) } else { setCat(id); setSearch(''); setQuery('') }
    setOpen(null)
  }

  /* Contact form */
  const set = k => e => { setForm(f => ({ ...f, [k]: e.target.value })); setErr(x => ({ ...x, [k]: '' })) }

  const submitTicket = (e) => {
    e.preventDefault()
    const x = {}
    if (!form.name.trim())                                        x.name = 'Enter your full name.'
    if (!form.email.trim() || !isEmail(form.email))               x.email = 'Enter a valid email address.'
    if (!form.category)                                           x.category = 'Select an issue category.'
    if (!form.subject.trim())                                     x.subject = 'Enter a subject.'
    if (form.message.trim().length < 20)                          x.message = 'Describe the issue in at least 20 characters.'
    setErr(x)
    if (Object.keys(x).length) return

    // Demo submission — added to the in-session list only, nothing is sent anywhere
    const id = `TCK-${1010 + tickets.length - DEMO_TICKETS.length}`
    setTickets(t => [...t, {
      id,
      subject: form.subject,
      date: new Date().toISOString().slice(0, 10),
      category: form.category,
      status: 'Open',
    }])
    toast('Support request submitted (demo) — no real ticket was sent.')
    setForm({ name: '', email: '', category: '', subject: '', message: '' })
  }

  const inputCls = (e) => cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20',
    e ? 'border-bad' : 'border-line focus:border-brand'
  )

  return (
    <div className="animate-rise space-y-8">

      {/* ── Header + hero search ─────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Help &amp; Support</h1>
        <p className="mt-1 text-sm text-muted">Find answers, get assistance, and learn how to use the CUI Freelancing Platform.</p>
      </div>

      <Card className="overflow-hidden">
        <div className="bg-navy px-6 py-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white">
              <LifeBuoy className="h-6 w-6" />
            </span>
            <h2 className="text-lg font-bold text-white">How can we help you today?</h2>
            <p className="mt-1 text-sm text-white/70">
              Search the help center or browse the categories below.
            </p>
            <form onSubmit={runSearch} className="mt-5 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for help, questions, or topics..."
                  aria-label="Search help topics"
                  className="h-11 w-full rounded-lg border-0 bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>
              <Button type="submit" size="lg" className="h-11">Search</Button>
            </form>
          </div>
        </div>
      </Card>

      {/* ── Category cards ───────────────────────────────────── */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-navy">Help Categories</h2>
          {cat && (
            <button onClick={() => setCat(null)} className="text-sm font-medium text-brand hover:underline">
              Clear filter
            </button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map(c => {
            const Icon = c.icon
            const active = cat === c.id
            return (
              <button
                key={c.id}
                onClick={() => pickCategory(c.id)}
                className={cn(
                  'group rounded-xl border bg-white p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-md',
                  active ? 'border-brand ring-2 ring-brand/20' : 'border-line'
                )}
              >
                <span className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-lg transition-colors',
                  active ? 'bg-brand text-white' : 'bg-brand-pale text-brand'
                )}>
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-bold text-navy">{c.label}</p>
                <p className="mt-1 text-xs text-muted">{c.desc}</p>
              </button>
            )
          })}
        </div>
      </section>

      {/* ── FAQ accordions ──────────────────────────────────── */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-navy">
            Frequently Asked Questions
            {cat && <span className="ml-2 text-sm font-medium text-brand">— {catLabel(cat)}</span>}
          </h2>
          {(search || cat) && (
            <span className="text-xs text-muted">{filtered.length} result{filtered.length === 1 ? '' : 's'}</span>
          )}
        </div>

        {search && cat === null && (
          <p className="mb-3 text-sm text-muted">
            Showing results for <span className="font-semibold text-navy">“{search}”</span>
            <button onClick={() => { setSearch(''); setQuery('') }} className="ml-2 text-brand hover:underline">Clear</button>
          </p>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white px-6 py-12 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-pale text-brand">
              <BookOpen className="h-6 w-6" />
            </span>
            <h3 className="font-bold text-navy">No matching questions</h3>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Try a different keyword, clear the category filter, or contact support below and we’ll help you directly.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([cid, items]) => (
              <div key={cid}>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-navy">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-pale text-brand">
                    {(() => { const I = CATEGORIES.find(c => c.id === cid).icon; return <I className="h-3.5 w-3.5" /> })()}
                  </span>
                  {catLabel(cid)}
                </h3>
                <div className="space-y-2">
                  {items.map((f) => {
                    const idx = FAQS.indexOf(f)
                    const isOpen = open === idx
                    return (
                      <div key={idx} className={cn(
                        'overflow-hidden rounded-xl border bg-white shadow-card transition-colors',
                        isOpen ? 'border-brand/40' : 'border-line'
                      )}>
                        <button
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-navy"
                          aria-expanded={isOpen}
                          onClick={() => setOpen(isOpen ? null : idx)}
                        >
                          {f.q}
                          <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', isOpen && 'rotate-180')} />
                        </button>
                        {isOpen && <p className="px-4 pb-4 text-sm leading-relaxed text-muted">{f.a}</p>}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Contact Support ─────────────────────────────────── */}
      <section className="grid gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-3">
          <h2 className="font-bold text-navy">Contact Support</h2>
          <p className="mt-1 mb-4 text-sm text-muted">
            Can’t find what you’re looking for? Send us a message describing the issue.
          </p>

          <form onSubmit={submitTicket} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Full name */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">Full Name <span className="text-bad">*</span></label>
                <input
                  value={form.name}
                  onChange={set('name')}
                  placeholder="Your full name"
                  className={inputCls(err.name)}
                />
                {err.name && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.name}</p>}
              </div>
              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">Email Address <span className="text-bad">*</span></label>
                <input
                  type="email"
                  value={form.email}
                  onChange={set('email')}
                  placeholder="you@cuivehari.edu.pk"
                  className={inputCls(err.email)}
                />
                {err.email && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.email}</p>}
              </div>
            </div>

            {/* Issue category */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-navy">Issue Category <span className="text-bad">*</span></label>
              <select
                value={form.category}
                onChange={set('category')}
                className={cn(inputCls(err.category), 'h-10 cursor-pointer')}
              >
                <option value="">Select a category…</option>
                {ISSUE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {err.category && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.category}</p>}
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-navy">Subject <span className="text-bad">*</span></label>
              <input
                value={form.subject}
                onChange={set('subject')}
                placeholder="Brief summary of the issue"
                className={inputCls(err.subject)}
              />
              {err.subject && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.subject}</p>}
            </div>

            {/* Message */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-navy">Message <span className="text-bad">*</span></label>
              <textarea
                rows={5}
                value={form.message}
                onChange={set('message')}
                placeholder="Describe your issue in detail — what happened, where, and what you expected."
                className={cn(inputCls(err.message), 'h-auto py-2.5 leading-relaxed')}
              />
              {err.message
                ? <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.message}</p>
                : <p className="text-xs text-muted">Minimum 20 characters.</p>}
            </div>

            <div className="rounded-lg border border-dashed border-warn/60 bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Demo mode — submitting this form does not create a real support ticket. Support ticket submission will be connected to the backend in a later phase.
            </div>

            <Button type="submit" size="lg">Submit Support Request</Button>
          </form>
        </Card>

        {/* My Support Requests */}
        <Card className="p-6 lg:col-span-2 self-start">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-bold text-navy">My Support Requests</h2>
            <Badge tone="warning">Demo data</Badge>
          </div>
          <p className="mb-4 text-xs text-muted">
            Sample requests shown below. New submissions from the form are added to this list for the current session only.
          </p>
          <div className="space-y-3">
            {tickets.map(t => (
              <div key={t.id} className="rounded-lg border border-line bg-page p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy">{t.subject}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      <span className="font-mono">{t.id}</span> · {t.category} ·{' '}
                      {new Date(t.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <Badge tone={statusTone[t.status]}>{t.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* ── Helpful resources ────────────────────────────────── */}
      <section>
        <h2 className="mb-3 font-bold text-navy">Helpful Resources</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {RESOURCES.map(r => {
            const Icon = r.icon
            return (
              <Link
                key={r.to}
                to={r.to}
                className="group flex items-center gap-3 rounded-xl border border-line bg-white p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-navy group-hover:text-brand">{r.label}</span>
                <ChevronDown className="ml-auto h-4 w-4 -rotate-90 text-muted transition-colors group-hover:text-brand" />
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
