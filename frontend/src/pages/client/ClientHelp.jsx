/**
 * Client Help & Support — /client/help
 *
 * Four sections:
 *   A. FAQ accordion with search + category filter
 *   B. Contact Support form (POST /complaints/client)
 *   C. My Support Requests (GET /complaints/client)
 *   D. Helpful links to existing client pages
 *
 * Backend: existing `complaints` table, two new client-only endpoints.
 * No new DB table required.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, ArrowRight, Bell, Briefcase, ChevronDown,
  FileText, HelpCircle, MessageSquare, Search, Settings,
  Sparkles, Star, Wallet, X,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState,
  LoadingState, StatusBadge, cn, useToast,
} from '../../components/ui'
import {
  getClientSupportRequests,
  createClientSupportRequest,
} from '../../services/clientSupportService'
import { getMyClientProjects } from '../../services/projectsService'
import { clearApiCache } from '../../services/api'

// ── FAQ data ──────────────────────────────────────────────────────────────────

const FAQ_CATEGORIES = [
  'All', 'Projects', 'Hiring', 'Proposals', 'Workspace',
  'Payments', 'Reviews', 'AI Tools', 'Account',
]

const FAQS = [
  // Projects
  { cat: 'Projects', q: 'How do I post a project?', a: 'Go to Post a Project in the sidebar. Complete the 4-step wizard: enter the project title, category, and description; add required skills; set your budget (PKR) and deadline; then review and publish. The project becomes visible to approved freelancers immediately.' },
  { cat: 'Projects', q: 'What project statuses mean?', a: '"Open" — accepting proposals. "In Progress" — a freelancer has been hired. "Under Review" (Submitted) — the freelancer submitted work. "Completed" — you approved the work. "Cancelled" — you cancelled before hiring.' },
  { cat: 'Projects', q: 'How do I cancel an open project?', a: 'On My Projects, find the project and use the Cancel button. Only open projects can be cancelled. Projects that are in progress cannot be cancelled through self-service — contact support if needed.' },
  { cat: 'Projects', q: 'Can I edit a project after posting?', a: 'Once a project is posted, editing is not currently available through the UI. Contact support if you need to change significant project details before any proposals are accepted.' },

  // Hiring
  { cat: 'Hiring', q: 'How do I find freelancers?', a: 'Use Find Freelancers in the Hiring section. Filter by skills, experience level, or search by name. Click View Profile to see their portfolio and reviews. Post a project so freelancers can apply, or browse to identify potential candidates.' },
  { cat: 'Hiring', q: 'Where can I see freelancers I have hired?', a: 'Hired Freelancers in the sidebar shows all accepted proposals with freelancer info, agreed amounts, and project status. Click Open Workspace on any card to access the full project workspace.' },
  { cat: 'Hiring', q: 'Can I hire more than one freelancer for a project?', a: 'Each project supports one accepted proposal. This ensures clear responsibility. If you need multiple freelancers, post separate projects for each scope of work.' },

  // Proposals
  { cat: 'Proposals', q: 'Where do I see received proposals?', a: 'Open Proposals Received in the Hiring section. Proposals are shown with the freelancer name, proposed amount, delivery days, and cover letter. Use the stats strip at the top to filter by status.' },
  { cat: 'Proposals', q: 'How do I accept a proposal?', a: 'On Proposals Received, click Review on a pending proposal, choose Accept, and optionally add a message. Accepting is atomic: the selected proposal becomes accepted, all other pending proposals are automatically rejected, and the project moves to in_progress.' },
  { cat: 'Proposals', q: 'Can I accept a proposal I already rejected?', a: 'No. Once a proposal is rejected it cannot be re-accepted. If no pending proposals remain, the project stays open for new proposals from other freelancers.' },
  { cat: 'Proposals', q: 'What happens to other proposals when I accept one?', a: 'All other pending proposals for that project are automatically rejected and the freelancers are notified. This is enforced at the database level to prevent duplicate hirings.' },

  // Workspace
  { cat: 'Workspace', q: 'How do I access a project workspace?', a: 'In My Projects or Hired Freelancers, click Open Workspace on any in-progress, submitted, or completed project. The workspace has tabs: Overview, Milestones, Submissions, Messages, and Activity.' },
  { cat: 'Workspace', q: 'How do I review submitted work?', a: 'On the Submissions tab in the workspace, click Review next to a pending submission. Choose Approve (marks project completed) or Request Revision (sends the project back to the freelancer). You can add an optional message.' },
  { cat: 'Workspace', q: 'How does project messaging work?', a: 'The Messages tab in every project workspace has a live chat with the hired freelancer. Messages use Supabase Realtime — new messages appear without refreshing. You can also access all conversations from Messages in the sidebar.' },
  { cat: 'Workspace', q: 'What are milestones?', a: 'Milestones are checklist items added during project setup. They give both you and the freelancer a shared understanding of progress. You can view milestone status on the Milestones tab, but editing milestones currently requires contacting support.' },

  // Payments
  { cat: 'Payments', q: 'Where can I see my payment history?', a: 'Go to Payments & Transactions in the Finance section. Summary cards show total paid, pending release, and refunded amounts. The table shows each transaction with status, project, and freelancer.' },
  { cat: 'Payments', q: 'How are payments processed?', a: 'Payments are currently recorded manually by the platform administrator. Automated escrow and online checkout (JazzCash, EasyPaisa, etc.) are planned for a future release. Contact support to initiate a payment for a completed project.' },
  { cat: 'Payments', q: 'What does "Pending Release" mean?', a: '"Pending Release" means funds have been placed in escrow but not yet released to the freelancer — typically while work is under review. "Paid" means the payment has been released to the freelancer.' },

  // Reviews
  { cat: 'Reviews', q: 'When can I review a freelancer?', a: 'You can review a freelancer once their project is marked as Completed. Go to Reviews & Ratings in the Finance section. The "Freelancers to Review" section lists all completed projects awaiting your feedback.' },
  { cat: 'Reviews', q: 'Can I edit a review after submitting?', a: 'Reviews cannot be edited after submission. Only one review per project is allowed. Contact support if you believe a review contains an error.' },
  { cat: 'Reviews', q: 'Where do my reviews appear?', a: 'Your reviews appear on the freelancer\'s public profile and their Reviews page. The freelancer\'s average rating is updated automatically.' },

  // AI Tools
  { cat: 'AI Tools', q: 'What AI tools are available for clients?', a: 'Three client AI tools are available: (1) Project Description Generator — creates a professional description from your inputs. (2) Budget Estimator — estimates a PKR range based on category and complexity. (3) Skills Recommender — suggests required skills for your project.' },
  { cat: 'AI Tools', q: 'Are the AI outputs guaranteed to be accurate?', a: 'AI tools provide structured suggestions, not guarantees. The description generator and budget estimator use rule-based logic. Always review AI-generated content before publishing a project. Future versions will integrate a real language model for more natural outputs.' },
  { cat: 'AI Tools', q: 'Can I use the AI description in my project post?', a: 'Yes. After generating a description, click "Use in Post a Project" to navigate directly to the project creation wizard. Copy the description into the form.' },

  // Account
  { cat: 'Account', q: 'How do I update my profile information?', a: 'Go to Account Settings in the Account & Support section. Under Personal Information, update your name, phone, city, headline, and bio. Click Save Changes.' },
  { cat: 'Account', q: 'How do I change my password?', a: 'In Account Settings → Account Security, enter your current password and your new password (at least 8 characters with a letter and number). Click Update Password.' },
  { cat: 'Account', q: 'What email address can I register with?', a: 'The platform requires a COMSATS-family email address (e.g. @cuilahore.edu.pk, @comsats.edu.pk, @cuivehari.edu.pk, @cuiatd.edu.pk, or @gmail.com may be allowed depending on the platform configuration).' },
]

const SUPPORT_CATEGORIES = [
  'Account Problem', 'Project Problem', 'Proposal Problem',
  'Payment Problem', 'Technical Issue', 'Other',
]

const HELPFUL_LINKS = [
  { to: '/client/projects',          label: 'My Projects',          icon: Briefcase },
  { to: '/client/proposals',         label: 'Proposals Received',   icon: FileText },
  { to: '/client/hired-freelancers', label: 'Hired Freelancers',    icon: Sparkles },
  { to: '/client/payments',          label: 'Payments',             icon: Wallet },
  { to: '/client/reviews',           label: 'Reviews & Ratings',    icon: Star },
  { to: '/client/ai-tools',          label: 'AI Tools',             icon: Sparkles },
  { to: '/client/settings',          label: 'Account Settings',     icon: Settings },
  { to: '/client/messages',          label: 'Messages',             icon: MessageSquare },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
}

function inputCls(err) {
  return cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400',
    'focus:outline-none focus:ring-2 focus:ring-brand/20',
    err ? 'border-bad' : 'border-line focus:border-brand',
  )
}

// ── A. FAQ Section ────────────────────────────────────────────────────────────

function FAQSection() {
  const [search,   setSearch]   = useState('')
  const [query,    setQuery]    = useState('')
  const [category, setCategory] = useState('All')
  const [open,     setOpen]     = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FAQS.filter(f => {
      if (category !== 'All' && f.cat !== category) return false
      if (!q) return true
      return f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    })
  }, [query, category])

  const grouped = useMemo(() => {
    const map = {}
    filtered.forEach(f => { (map[f.cat] ??= []).push(f) })
    return map
  }, [filtered])

  return (
    <div className="space-y-5">
      {/* Search */}
      <Card className="p-4">
        <form onSubmit={e => { e.preventDefault(); setQuery(search) }} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search frequently asked questions…"
              className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>
          <Button type="submit" size="sm">Search</Button>
          {query && (
            <button type="button" onClick={() => { setSearch(''); setQuery('') }}
              className="flex h-10 items-center gap-1 rounded-lg border border-line px-3 text-sm text-muted hover:border-bad hover:text-bad transition-colors">
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {/* Category chips */}
        <div className="mt-3 flex flex-wrap gap-2">
          {FAQ_CATEGORIES.map(c => (
            <button
              key={c}
              onClick={() => { setCategory(c); setOpen(null) }}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-semibold transition-all',
                category === c
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-navy hover:border-brand/40 hover:bg-brand-pale',
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </Card>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No matching questions"
          text="Try different keywords or clear the category filter."
          action={<Button variant="outline" size="sm" onClick={() => { setSearch(''); setQuery(''); setCategory('All') }}>Clear filters</Button>}
        />
      ) : (
        Object.entries(grouped).map(([cat, items]) => (
          <div key={cat}>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{cat}</p>
            <div className="space-y-2">
              {items.map((f, idx) => {
                const key = `${cat}-${idx}`
                const isOpen = open === key
                return (
                  <div key={key} className={cn(
                    'overflow-hidden rounded-xl border bg-white transition-colors',
                    isOpen ? 'border-brand/40' : 'border-line',
                  )}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-navy"
                      aria-expanded={isOpen}
                      onClick={() => setOpen(isOpen ? null : key)}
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
        ))
      )}
    </div>
  )
}

// ── B. Contact Support Form ───────────────────────────────────────────────────

function ContactForm({ onSuccess }) {
  const toast   = useToast()
  const [form,  setForm]  = useState({ subject: '', category: '', description: '', project_id: '' })
  const [err,   setErr]   = useState({})
  const [busy,  setBusy]  = useState(false)
  const [projects, setProjects] = useState([])

  useEffect(() => {
    getMyClientProjects({ page_size: 50 })
      .then(res => setProjects(res.items ?? []))
      .catch(() => {})
  }, [])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    const x = {}
    if (!form.subject.trim())                    x.subject     = 'Enter a subject.'
    if (!form.category)                          x.category    = 'Select a category.'
    if (form.description.trim().length < 20)     x.description = 'Describe the issue in at least 20 characters.'
    setErr(x)
    if (Object.keys(x).length) return

    setBusy(true)
    try {
      await createClientSupportRequest({
        subject:     form.subject.trim(),
        category:    form.category,
        description: form.description.trim(),
        project_id:  form.project_id || undefined,
      })
      clearApiCache()
      toast('Support request submitted. We will review it shortly.')
      setForm({ subject: '', category: '', description: '', project_id: '' })
      setErr({})
      onSuccess()
    } catch (err) {
      toast(err?.message ?? 'Failed to submit request.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="p-6">
      <h2 className="mb-4 font-bold text-navy">Contact Support</h2>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy">
              Subject <span className="text-bad">*</span>
            </label>
            <input value={form.subject} onChange={set('subject')}
              placeholder="Brief summary of the issue" className={inputCls(err.subject)} />
            {err.subject && <p className="mt-1 flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.subject}</p>}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy">
              Category <span className="text-bad">*</span>
            </label>
            <select value={form.category} onChange={set('category')}
              className={cn(inputCls(err.category), 'cursor-pointer')}>
              <option value="">Select a category…</option>
              {SUPPORT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {err.category && <p className="mt-1 flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.category}</p>}
          </div>
        </div>

        {projects.length > 0 && (
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy">
              Related Project <span className="font-normal text-muted">(optional)</span>
            </label>
            <select value={form.project_id} onChange={set('project_id')}
              className={cn(inputCls(false), 'cursor-pointer')}>
              <option value="">No specific project</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy">
            Description <span className="text-bad">*</span>
          </label>
          <textarea rows={5} value={form.description} onChange={set('description')}
            placeholder="Describe the issue in detail — what happened, where, and what you expected."
            className={cn(inputCls(err.description), 'h-auto py-2.5 leading-relaxed')} />
          {err.description
            ? <p className="mt-1 flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.description}</p>
            : <p className="mt-1 text-xs text-muted">Minimum 20 characters.</p>}
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-dashed border-brand/20 bg-brand-pale/40 p-3 text-xs text-muted">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          Requests are reviewed by platform administrators. No automated replies are sent.
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={busy} disabled={busy}>
            Submit Support Request
          </Button>
        </div>
      </form>
    </Card>
  )
}

// ── C. My Support Requests ────────────────────────────────────────────────────

const STATUS_TONE = {
  open:         'warning',
  under_review: 'blue',
  resolved:     'success',
  closed:       'neutral',
}

function MyRequestsSection({ refreshTrigger }) {
  const [requests, setRequests] = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getClientSupportRequests()
      setRequests(data ?? [])
    } catch (e) {
      setError(e?.message ?? 'Could not load support requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load, refreshTrigger])

  if (loading) return <LoadingState label="Loading your requests…" />
  if (error)   return <ErrorState title="Could not load requests" text={error} onRetry={load} />

  return (
    <div className="space-y-3">
      {(requests ?? []).length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No support requests yet"
          text="Your submitted support requests will appear here."
        />
      ) : (
        (requests ?? []).map(r => (
          <Card key={r.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-navy">{r.subject}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {fmtDate(r.created_at)}
                  {r.project_title && ` · Project: ${r.project_title}`}
                </p>
              </div>
              <StatusBadge status={r.status} />
            </div>
            {r.description && (
              <p className="mt-2 line-clamp-2 text-sm text-muted">{r.description}</p>
            )}
            <p className="mt-2 text-xs text-muted">
              Ticket ID: <span className="font-mono">{r.id.slice(0, 8).toUpperCase()}</span>
            </p>
          </Card>
        ))
      )}
    </div>
  )
}

// ── D. Helpful navigation links ───────────────────────────────────────────────

function HelpfulLinks() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {HELPFUL_LINKS.map(l => {
        const Icon = l.icon
        return (
          <Link key={l.to} to={l.to}
            className="group flex items-center gap-3 rounded-xl border border-line bg-white p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold text-navy group-hover:text-brand">{l.label}</span>
            <ArrowRight className="ml-auto h-4 w-4 text-muted transition-colors group-hover:text-brand" />
          </Link>
        )
      })}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'faq',      label: 'FAQs' },
  { id: 'contact',  label: 'Contact Support' },
  { id: 'requests', label: 'My Requests' },
  { id: 'links',    label: 'Quick Links' },
]

export default function ClientHelp() {
  const [tab,     setTab]     = useState('faq')
  const [refresh, setRefresh] = useState(0)

  const handleSubmitSuccess = () => {
    setRefresh(r => r + 1)
    setTab('requests')
  }

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Help & Support</h1>
        <p className="mt-1 text-sm text-muted">
          Find answers, contact support, and track your requests.
        </p>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
              tab === t.id
                ? 'border-brand text-brand'
                : 'border-transparent text-muted hover:text-navy',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'faq'      && <FAQSection />}
      {tab === 'contact'  && <ContactForm onSuccess={handleSubmitSuccess} />}
      {tab === 'requests' && <MyRequestsSection refreshTrigger={refresh} />}
      {tab === 'links'    && <HelpfulLinks />}
    </div>
  )
}
