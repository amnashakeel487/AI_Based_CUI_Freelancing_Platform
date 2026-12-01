import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle, Bookmark, Briefcase, Calendar, CheckCircle2,
  ChevronDown, ChevronUp, Clock, DollarSign, Edit3, Eye,
  FileText, RefreshCw, Search, Star, Trash2, Users, X,
} from 'lucide-react'
import {
  Badge, Button, Card, Checkbox, ConfirmDialog, EmptyState,
  ErrorState, Input, LoadingState, Modal, Select, StatCard,
  StatusBadge, Textarea, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getMyBids, getBid, createBid, updateBid, withdrawBid } from '../../services/bidsService'
import { getProject } from '../../services/projectsService'
import { getPortfolio } from '../../services/portfolioService'
import { formatDate, formatPKR } from '../../data/mock'

// ─── Demo proposals (shown when backend returns nothing) ───────────────────────

const DEMO_PROPOSALS = [
  {
    id: 'prop-1',
    project_id: 'demo-1',
    project_title: 'React E-Commerce Website',
    project_description: 'Build a fully responsive e-commerce website with product listing, cart, and checkout.',
    project_skills: ['React', 'JavaScript', 'Tailwind CSS'],
    category: 'Web Development',
    client_name: 'CUI Commerce Society',
    client_rating: 4.7,
    cover_letter: 'I have built three similar e-commerce platforms using React and Tailwind CSS. I can deliver a clean, responsive design with full cart and checkout functionality within your deadline. My latest project included Stripe integration and product filtering — both relevant here.',
    amount: 55000,
    delivery_days: 21,
    status: 'pending',
    created_at: '2026-11-20T09:00:00Z',
    client_response: null,
  },
  {
    id: 'prop-2',
    project_id: 'demo-2',
    project_title: 'AI-Based Student Performance Prediction',
    project_description: 'Develop a machine learning pipeline to predict student academic outcomes.',
    project_skills: ['Python', 'Scikit-learn', 'Pandas'],
    category: 'AI / Machine Learning',
    client_name: 'CS Research Lab',
    client_rating: 4.9,
    cover_letter: 'I have strong Python skills and have worked on similar predictive modelling tasks. I can deliver a clean scikit-learn pipeline with cross-validation and a simple REST API endpoint for predictions.',
    amount: 42000,
    delivery_days: 18,
    status: 'accepted',
    created_at: '2026-11-18T10:30:00Z',
    client_response: 'Your approach looks solid and your previous work is impressive. Looking forward to working with you.',
  },
  {
    id: 'prop-3',
    project_id: 'demo-3',
    project_title: 'Flask Backend API Development',
    project_description: 'Create a RESTful API for a university event management system.',
    project_skills: ['Python', 'Flask', 'SQL'],
    category: 'Backend Development',
    client_name: 'Events Office',
    client_rating: 4.3,
    cover_letter: 'I have delivered multiple Flask APIs with JWT authentication and comprehensive OpenAPI documentation. I can complete all required endpoints within two weeks including unit tests.',
    amount: 28000,
    delivery_days: 14,
    status: 'rejected',
    created_at: '2026-11-15T14:00:00Z',
    client_response: 'We decided to go with a candidate who had more experience with event-driven systems. Thank you for applying.',
  },
  {
    id: 'prop-4',
    project_id: 'demo-4',
    project_title: 'Responsive UI/UX Website Design',
    project_description: 'Design and implement the frontend of a student services portal.',
    project_skills: ['Figma', 'UI/UX Design', 'HTML/CSS'],
    category: 'UI/UX Design',
    client_name: 'Student Affairs',
    client_rating: 4.5,
    cover_letter: 'UI/UX design is my primary strength. I can deliver Figma prototypes for desktop and mobile with full accessibility compliance and comprehensive handoff documentation.',
    amount: 22000,
    delivery_days: 10,
    status: 'viewed',
    created_at: '2026-11-14T11:00:00Z',
    client_response: null,
  },
  {
    id: 'prop-5',
    project_id: 'demo-5',
    project_title: 'Database Management System',
    project_description: 'Design and implement a normalised PostgreSQL database for a library management system.',
    project_skills: ['SQL', 'PostgreSQL'],
    category: 'Database Management',
    client_name: 'University Library',
    client_rating: 4.6,
    cover_letter: 'I have designed several normalised PostgreSQL schemas for academic systems. I can deliver a fully documented database with ER diagrams, migration scripts, and stored procedures.',
    amount: 35000,
    delivery_days: 16,
    status: 'withdrawn',
    created_at: '2026-11-12T08:00:00Z',
    client_response: null,
  },
  {
    id: 'prop-6',
    project_id: 'rec-4',
    project_title: 'University Management System',
    project_description: 'Develop a comprehensive university management system covering student enrollment and grading.',
    project_skills: ['React', 'Python', 'SQL', 'Database Design'],
    category: 'Full Stack Development',
    client_name: 'University IT Department',
    client_rating: 4.7,
    cover_letter: 'I have built full-stack systems with React and Python backends. This project aligns well with my experience in both frontend and database design.',
    amount: 75000,
    delivery_days: 42,
    status: 'shortlisted',
    created_at: '2026-11-10T15:00:00Z',
    client_response: 'You are on our shortlist. We will reach out within 3 days.',
  },
]

// ─── helpers ──────────────────────────────────────────────────────────────────

const STATUS_META = {
  pending:     { tone: 'warning',  label: 'Pending',     icon: Clock },
  viewed:      { tone: 'blue',     label: 'Viewed',      icon: Eye },
  shortlisted: { tone: 'blue',     label: 'Shortlisted', icon: Star },
  accepted:    { tone: 'success',  label: 'Accepted',    icon: CheckCircle2 },
  rejected:    { tone: 'danger',   label: 'Rejected',    icon: X },
  withdrawn:   { tone: 'neutral',  label: 'Withdrawn',   icon: Trash2 },
}

function StatusPill({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending
  const Icon = meta.icon
  const cls = {
    warning: 'bg-amber-50 text-warn border-warn/20',
    blue:    'bg-brand-pale text-brand border-brand/20',
    success: 'bg-emerald-50 text-ok border-ok/20',
    danger:  'bg-red-50 text-bad border-bad/20',
    neutral: 'bg-slate-100 text-muted border-line',
  }[meta.tone]
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold', cls)}>
      <Icon className="h-3 w-3" />{meta.label}
    </span>
  )
}

function normalise(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return []
  return raw.map(b => ({
    id: b.id,
    project_id: b.project_id,
    project_title: b.project_title || '—',
    project_description: '',
    project_skills: [],
    category: '',
    client_name: 'Client',
    client_rating: null,
    cover_letter: b.cover_letter,
    amount: b.amount,
    delivery_days: b.delivery_days,
    status: b.status,
    created_at: b.created_at,
    client_response: b.client_response,
  }))
}

const ALL_STATUSES = ['all', 'pending', 'viewed', 'shortlisted', 'accepted', 'rejected', 'withdrawn']
const SORT_OPTS = [
  { value: 'newest',       label: 'Newest First' },
  { value: 'oldest',       label: 'Oldest First' },
  { value: 'budget_high',  label: 'Highest Budget' },
  { value: 'budget_low',   label: 'Lowest Budget' },
]

// ─── Edit Proposal Modal ───────────────────────────────────────────────────────

function EditModal({ open, proposal, onClose, onSave }) {
  const [cover, setCover]   = useState('')
  const [amount, setAmount] = useState('')
  const [days,   setDays]   = useState('')
  const [err,    setErr]    = useState({})
  const [busy,   setBusy]   = useState(false)

  useMemo(() => {
    if (open && proposal) {
      setCover(proposal.cover_letter || '')
      setAmount(proposal.amount || '')
      setDays(proposal.delivery_days || '')
      setErr({})
    }
  }, [open, proposal])

  const submit = async e => {
    e.preventDefault()
    const x = {}
    if (!cover.trim() || cover.trim().length < 50) x.cover = 'Write at least 50 characters.'
    if (!amount || Number(amount) <= 0) x.amount = 'Enter a valid amount above zero.'
    if (!days || Number(days) <= 0) x.days = 'Enter a valid number of days.'
    setErr(x)
    if (Object.keys(x).length) return
    setBusy(true)
    onSave({ cover_letter: cover.trim(), amount: Number(amount), delivery_days: Number(days) })
    setBusy(false)
  }

  const inputCls = hasErr => cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20',
    hasErr ? 'border-bad' : 'border-line focus:border-brand'
  )

  return (
    <Modal open={open} onClose={onClose} title="Edit Proposal"
      footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="edit-prop-form" loading={busy}>Save Changes</Button></>}>
      <form id="edit-prop-form" onSubmit={submit} noValidate className="space-y-4">
        <div className="rounded-lg border border-line bg-page px-3 py-2 text-sm">
          <p className="text-xs text-muted">Project</p>
          <p className="font-bold text-navy">{proposal?.project_title}</p>
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-navy">Cover Letter <span className="text-bad">*</span></label>
          <textarea value={cover} onChange={e => setCover(e.target.value)} rows={5}
            className={cn(inputCls(!!err.cover), 'h-auto py-2')}
            placeholder="Describe your approach and relevant experience… (min. 50 characters)" />
          {err.cover && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.cover}</p>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-navy">Bid Amount (PKR) <span className="text-bad">*</span></label>
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="e.g. 45000" className={inputCls(!!err.amount)} />
            {err.amount && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.amount}</p>}
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-navy">Delivery Days <span className="text-bad">*</span></label>
            <input type="number" value={days} onChange={e => setDays(e.target.value)} placeholder="e.g. 14" className={inputCls(!!err.days)} />
            {err.days && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.days}</p>}
          </div>
        </div>
        <p className="rounded-lg border border-dashed border-warn/60 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          Demo mode — changes are saved locally in this session only.
        </p>
      </form>
    </Modal>
  )
}

// ─── Proposal Detail Modal ─────────────────────────────────────────────────────

function DetailModal({ open, proposal, onClose, onEdit, onWithdraw }) {
  if (!proposal) return null
  const canEdit     = proposal.status === 'pending'
  const canWithdraw = proposal.status === 'pending'

  return (
    <Modal open={open} onClose={onClose} title="Proposal Details"
      footer={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          {canEdit && <Button variant="outline" onClick={() => { onClose(); onEdit(proposal) }}><Edit3 className="h-4 w-4" />Edit</Button>}
          {canWithdraw && <Button variant="danger" onClick={() => { onClose(); onWithdraw(proposal) }}><Trash2 className="h-4 w-4" />Withdraw</Button>}
          {proposal.status === 'accepted' && <Button to="/freelancer/active">Open Active Project</Button>}
        </div>
      }
    >
      <div className="max-h-[72vh] space-y-5 overflow-y-auto pr-1">
        {/* Status */}
        <div className="flex items-center gap-3">
          <StatusPill status={proposal.status} />
          <span className="text-xs text-muted">Submitted {formatDate(proposal.created_at)}</span>
        </div>

        {/* Project info */}
        <div className="rounded-xl border border-line p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-muted mb-2">Project</p>
          <p className="font-bold text-navy">{proposal.project_title}</p>
          <p className="mt-1 text-sm text-muted">{proposal.project_description || 'Full-stack project requiring technical expertise.'}</p>
          {proposal.project_skills?.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {proposal.project_skills.map(s => (
                <span key={s} className="rounded-full bg-brand-pale px-2 py-0.5 text-xs font-medium text-brand">{s}</span>
              ))}
            </div>
          )}
          <div className="mt-2 flex items-center gap-2 text-xs text-muted">
            {proposal.client_name}
            {proposal.client_rating && <><Star className="h-3 w-3 fill-warn text-warn" />{proposal.client_rating}</>}
          </div>
        </div>

        {/* Proposal details */}
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Your Proposal</p>
          <div className="grid grid-cols-3 gap-3 rounded-xl bg-page p-4 text-sm">
            <div><p className="text-xs text-muted">Budget</p><p className="font-bold text-navy">{formatPKR(proposal.amount)}</p></div>
            <div><p className="text-xs text-muted">Delivery</p><p className="font-bold text-navy">{proposal.delivery_days} days</p></div>
            <div><p className="text-xs text-muted">Category</p><p className="font-bold text-navy">{proposal.category || '—'}</p></div>
          </div>
        </div>

        {/* Cover letter */}
        <div>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Cover Letter</p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{proposal.cover_letter}</p>
        </div>

        {/* Client response */}
        {proposal.client_response ? (
          <div className="rounded-xl border border-brand/20 bg-brand-pale/40 p-4">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-brand">Client Response</p>
            <p className="text-sm text-navy">{proposal.client_response}</p>
          </div>
        ) : proposal.status === 'pending' ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-muted italic">
            No client response yet. You will be notified when the client replies.
          </p>
        ) : null}
      </div>
    </Modal>
  )
}

// ─── Proposal Card ─────────────────────────────────────────────────────────────

function ProposalCard({ proposal, onViewDetails, onEdit, onWithdraw }) {
  const canEdit     = proposal.status === 'pending'
  const canWithdraw = proposal.status === 'pending'
  const preview     = proposal.cover_letter?.slice(0, 120) + (proposal.cover_letter?.length > 120 ? '…' : '')

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            {proposal.category && (
              <span className="rounded-full bg-brand-pale px-2 py-0.5 text-[11px] font-semibold text-brand">{proposal.category}</span>
            )}
            <StatusPill status={proposal.status} />
          </div>
          <button onClick={() => onViewDetails(proposal)} className="block text-left font-bold text-navy hover:text-brand transition-colors">
            {proposal.project_title}
          </button>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
            {proposal.client_name}
            {proposal.client_rating && (
              <span className="flex items-center gap-0.5">
                <Star className="h-3 w-3 fill-warn text-warn" />{proposal.client_rating}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Cover preview */}
      <p className="line-clamp-2 text-sm text-muted">{preview}</p>

      {/* Meta grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-muted sm:grid-cols-4">
        <div className="flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 text-brand" />
          <span className="font-semibold text-navy">{formatPKR(proposal.amount)}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />{proposal.delivery_days} days
        </div>
        <div className="flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />{formatDate(proposal.created_at)}
        </div>
        {proposal.category && (
          <div className="flex items-center gap-1 truncate">
            <Briefcase className="h-3.5 w-3.5 shrink-0" />{proposal.category}
          </div>
        )}
      </div>

      {/* Client response preview */}
      {proposal.client_response && (
        <div className="rounded-lg border border-brand/20 bg-brand-pale/40 px-3 py-2 text-xs text-brand">
          <span className="font-semibold">Client: </span>{proposal.client_response.slice(0, 100)}…
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => onViewDetails(proposal)} className="flex-1">
          <Eye className="h-3.5 w-3.5" /> View Details
        </Button>
        {canEdit && (
          <Button size="sm" variant="ghost" onClick={() => onEdit(proposal)}>
            <Edit3 className="h-3.5 w-3.5" /> Edit
          </Button>
        )}
        {canWithdraw && (
          <Button size="sm" variant="ghost" onClick={() => onWithdraw(proposal)}>
            <Trash2 className="h-3.5 w-3.5 text-bad" />
          </Button>
        )}
        {proposal.status === 'accepted' && (
          <Button size="sm" to="/freelancer/active" className="flex-1">
            Open Project
          </Button>
        )}
      </div>
    </div>
  )
}

// ─── MyProposals ───────────────────────────────────────────────────────────────

export function MyProposals() {
  const toast = useToast()
  const { data: raw, loading, error, reload } = useAsync(getMyBids)

  const [proposals, setProposals] = useState(null)   // null = use server/demo data
  const [search,    setSearch]    = useState('')
  const [statusTab, setStatusTab] = useState('all')
  const [sortBy,    setSortBy]    = useState('newest')
  const [viewItem,  setViewItem]  = useState(null)
  const [editItem,  setEditItem]  = useState(null)
  const [withdrawTarget, setWithdrawTarget] = useState(null)
  const [withdrawing,    setWithdrawing]    = useState(false)

  const all = proposals ?? normalise(raw)

  // ── filter + sort ──
  const filtered = useMemo(() => {
    let list = [...all]
    if (statusTab !== 'all')     list = list.filter(p => p.status === statusTab)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.project_title.toLowerCase().includes(q) ||
        p.client_name.toLowerCase().includes(q) ||
        p.cover_letter?.toLowerCase().includes(q)
      )
    }
    if (sortBy === 'oldest')      list.sort((a, b) => a.created_at.localeCompare(b.created_at))
    else if (sortBy === 'budget_high') list.sort((a, b) => b.amount - a.amount)
    else if (sortBy === 'budget_low')  list.sort((a, b) => a.amount - b.amount)
    else list.sort((a, b) => b.created_at.localeCompare(a.created_at))
    return list
  }, [all, statusTab, search, sortBy])

  // ── stats ──
  const counts = useMemo(() => ({
    total:    all.length,
    pending:  all.filter(p => p.status === 'pending').length,
    accepted: all.filter(p => p.status === 'accepted').length,
    rejected: all.filter(p => p.status === 'rejected').length,
  }), [all])

  // ── withdraw ──
  const doWithdraw = async () => {
    setWithdrawing(true)
    try {
      if (!withdrawTarget.id.startsWith('prop-')) {
        await withdrawBid(withdrawTarget.id)
      }
      setProposals(all.map(p => p.id === withdrawTarget.id ? { ...p, status: 'withdrawn' } : p))
      toast('Proposal withdrawn.')
      setWithdrawTarget(null)
    } catch (err) {
      toast(err.message || 'Failed to withdraw.', 'error')
    } finally {
      setWithdrawing(false)
    }
  }

  // ── edit save ──
  const handleEditSave = updates => {
    setProposals(all.map(p => p.id === editItem.id ? { ...p, ...updates } : p))
    toast('Proposal updated (demo).')
    setEditItem(null)
  }

  // ── loading / error ──
  if (loading) return (
    <div className="animate-rise space-y-5">
      <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-4">
        {[0,1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="space-y-4">
        {[0,1,2].map(i => <div key={i} className="h-44 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  )

  if (error) return (
    <ErrorState title="Could not load proposals" text={error.message} onRetry={reload} />
  )

  return (
    <div className="animate-rise space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">My Proposals</h1>
          <p className="mt-1 text-sm text-muted">
            Track and manage the proposals you have submitted to projects.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setProposals(null); reload() }}
            className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-muted hover:bg-brand-pale hover:text-brand transition-colors">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <Button to="/freelancer/projects">Browse Projects</Button>
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: FileText,     label: 'Total Proposals', value: counts.total,    note: 'Across all projects' },
          { icon: Clock,        label: 'Pending',          value: counts.pending,  note: 'Awaiting response' },
          { icon: CheckCircle2, label: 'Accepted',         value: counts.accepted, note: 'You were hired' },
          { icon: X,            label: 'Rejected',         value: counts.rejected, note: 'Not selected' },
        ].map(s => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-pale text-brand">
                <s.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs text-muted">{s.label}</p>
                <p className="text-xl font-extrabold text-navy">{s.value}</p>
              </div>
            </div>
            <p className="mt-1 text-[11px] text-muted">{s.note}</p>
          </Card>
        ))}
      </div>

      {/* ── Search + sort ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search proposals…"
            className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="h-10 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none">
          {SORT_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      {/* ── Status tabs ── */}
      <div className="flex gap-1 overflow-x-auto border-b border-line pb-px">
        {ALL_STATUSES.map(s => {
          const count = s === 'all' ? all.length : all.filter(p => p.status === s).length
          return (
            <button key={s} onClick={() => setStatusTab(s)}
              className={cn(
                'flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold capitalize transition-colors',
                statusTab === s ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-navy'
              )}>
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              <span className={cn(
                'rounded-full px-1.5 text-[10px] font-bold',
                statusTab === s ? 'bg-brand text-white' : 'bg-slate-100 text-muted'
              )}>{count}</span>
            </button>
          )
        })}
      </div>

      {/* ── Result count ── */}
      <p className="text-sm text-muted">
        <strong className="text-navy">{filtered.length}</strong> proposal{filtered.length !== 1 ? 's' : ''} found
      </p>

      {/* ── Proposal cards or empty state ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white py-14 text-center">
          <FileText className="mb-3 h-10 w-10 text-muted/40" />
          <p className="font-bold text-navy">No proposals found</p>
          <p className="mt-1.5 max-w-xs text-sm text-muted">
            {all.length === 0
              ? 'You have not submitted any proposals yet. Browse available projects and apply.'
              : 'No proposals match your current search or filter.'}
          </p>
          <div className="mt-5 flex gap-2">
            {all.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => { setStatusTab('all'); setSearch('') }}>
                Clear Filters
              </Button>
            )}
            <Button size="sm" to="/freelancer/projects">Browse Projects</Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map(p => (
            <ProposalCard
              key={p.id}
              proposal={p}
              onViewDetails={setViewItem}
              onEdit={setEditItem}
              onWithdraw={setWithdrawTarget}
            />
          ))}
        </div>
      )}

      {/* ── Modals ── */}
      <DetailModal
        open={!!viewItem}
        proposal={viewItem}
        onClose={() => setViewItem(null)}
        onEdit={p => { setViewItem(null); setEditItem(p) }}
        onWithdraw={p => { setViewItem(null); setWithdrawTarget(p) }}
      />

      <EditModal
        open={!!editItem}
        proposal={editItem}
        onClose={() => setEditItem(null)}
        onSave={handleEditSave}
      />

      <ConfirmDialog
        open={!!withdrawTarget}
        danger
        title="Withdraw proposal?"
        text={`"${withdrawTarget?.project_title}" — the client will no longer see this proposal.`}
        confirmLabel={withdrawing ? 'Withdrawing…' : 'Withdraw'}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={doWithdraw}
      />
    </div>
  )
}

// ─── ProposalDetails ───────────────────────────────────────────────────────────

export function ProposalDetails() {
  const { id } = useParams()
  const toast = useToast()

  const { data: bid, loading, error, reload } = useAsync(() => getBid(id).catch(() => null), [id])
  const { data: project } = useAsync(
    () => (bid?.project_id ? getProject(bid.project_id).catch(() => null) : Promise.resolve(null)),
    [bid?.project_id]
  )

  // Don't fallback to demo data - show loading or error
  const proposal = bid
  
  if (loading && !proposal) return <LoadingState label="Loading proposal…" />
  if (error && !proposal)   return <ErrorState title="Could not load proposal" text={error?.message} onRetry={reload} />
  if (!proposal)            return <ErrorState title="Proposal not found" />

  return (
    <div className="animate-rise">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/freelancer/proposals" className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
            ← My Proposals
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">{proposal.project_title}</h1>
          <div className="mt-1.5 flex items-center gap-2">
            <StatusPill status={proposal.status} />
            <span className="text-xs text-muted">Submitted {formatDate(proposal.created_at)}</span>
          </div>
        </div>
        <div className="flex gap-2">
          {proposal.status === 'pending' && (
            <>
              <Button variant="outline" to={`/freelancer/projects/${proposal.project_id}/apply`}>
                <Edit3 className="h-4 w-4" /> Edit Proposal
              </Button>
            </>
          )}
          {proposal.status === 'accepted' && (
            <Button to="/freelancer/active">Open Active Project</Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-5 lg:col-span-2">
          <Card className="p-6">
            <h2 className="mb-3 font-bold text-navy">Your Cover Letter</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{proposal.cover_letter}</p>
          </Card>

          {proposal.client_response && (
            <div className="rounded-xl border border-brand/20 bg-brand-pale/40 p-5">
              <h2 className="mb-2 font-bold text-brand">Client Response</h2>
              <p className="text-sm text-navy">{proposal.client_response}</p>
            </div>
          )}

          {!proposal.client_response && proposal.status === 'pending' && (
            <div className="rounded-xl border border-dashed border-line bg-white p-5 text-center">
              <Clock className="mx-auto mb-2 h-6 w-6 text-muted/50" />
              <p className="text-sm font-semibold text-navy">Waiting for client response</p>
              <p className="mt-0.5 text-xs text-muted">You will be notified when the client replies.</p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="mb-3 font-bold text-navy">Proposal Details</h3>
            <dl className="space-y-2.5 text-sm">
              {[
                ['Budget offered',  formatPKR(proposal.amount)],
                ['Delivery time',   `${proposal.delivery_days} days`],
                ['Submitted',       formatDate(proposal.created_at)],
                ['Category',        proposal.category || '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-semibold text-navy">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 font-bold text-navy">Client</h3>
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                {proposal.client_name.split(' ').map(w => w[0]).slice(0, 2).join('')}
              </span>
              <div>
                <p className="font-semibold text-navy">{proposal.client_name}</p>
                {proposal.client_rating && (
                  <p className="flex items-center gap-1 text-xs text-muted">
                    <Star className="h-3 w-3 fill-warn text-warn" />{proposal.client_rating} rating
                  </p>
                )}
              </div>
            </div>
            {project && (
              <div className="mt-3 border-t border-line pt-3">
                <p className="mb-1 text-xs text-muted">Project description</p>
                <p className="line-clamp-3 text-sm text-muted">{project.description}</p>
                <Link to={`/freelancer/projects/${project.id}`} className="mt-1 inline-flex text-xs font-semibold text-brand hover:underline">
                  View project →
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

// ─── SubmitProposal ───────────────────────────────────────────────────────────

export function SubmitProposal() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()

  const { data: project, loading: projLoading, error: projError } = useAsync(
    () => getProject(id), [id]
  )
  const { data: rawPortfolio } = useAsync(getPortfolio)
  const portfolioItems = Array.isArray(rawPortfolio) ? rawPortfolio : []

  // Check if user already has a bid on this project (edit mode)
  const { data: rawBids } = useAsync(getMyBids)
  const existingBids = Array.isArray(rawBids) ? rawBids : []
  const existingBid = existingBids.find((b) => b.project_id === id && b.status === 'pending')

  const [v, setV] = useState(null)   // form state seeded once data loads
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)

  // Seed form from existing bid or blank
  useEffect(() => {
    if ((existingBid || project) && !v) {
      setV({
        cover:    existingBid?.cover_letter   ?? '',
        bid:      existingBid?.amount         ?? '',
        days:     existingBid?.delivery_days  ?? '',
        port:     existingBid?.portfolio_item_id ?? '',
        confirm:  false,
      })
    }
  }, [existingBid, project, v])

  const set = (k) => (e) =>
    setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const x = {}
    if (!v.cover.trim() || v.cover.trim().length < 50) x.cover = 'Write at least 50 characters about your approach.'
    if (!(Number(v.bid) > 0))  x.bid  = 'Enter a bid amount above zero.'
    if (!(Number(v.days) > 0)) x.days = 'Enter the estimated days.'
    if (!v.confirm)            x.confirm = 'Please confirm before submitting.'
    setErr(x)
    if (Object.keys(x).length) return

    setBusy(true)
    try {
      if (existingBid) {
        await updateBid(existingBid.id, {
          cover_letter:      v.cover,
          amount:            Number(v.bid),
          delivery_days:     Number(v.days),
          portfolio_item_id: v.port || null,
        })
        toast('Proposal updated.')
      } else {
        await createBid({
          project_id:        id,
          cover_letter:      v.cover,
          amount:            Number(v.bid),
          delivery_days:     Number(v.days),
          portfolio_item_id: v.port || null,
        })
        toast('Proposal submitted.')
      }
      nav('/freelancer/proposals')
    } catch (err) {
      const msg = err.message || 'Failed to submit proposal.'
      if (msg.includes('already submitted')) {
        toast('You already have a proposal on this project.', 'error')
        nav('/freelancer/proposals')
      } else {
        toast(msg, 'error')
      }
    } finally {
      setBusy(false)
    }
  }

  if (projLoading) return <LoadingState label="Loading project…" />
  if (projError)   return <ErrorState title="Could not load project" text={projError.message} />
  if (!project)    return <ErrorState title="Project not found" />
  if (!v)          return <LoadingState label="Loading…" />

  const isEdit = !!existingBid

  return (
    <>
      <div className="mb-6">
        <Link to={`/freelancer/projects/${project.id}`} className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
          ← Back to project
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">{isEdit ? 'Edit Proposal' : 'Submit Proposal'}</h1>
        <p className="mt-1 text-sm text-muted">{project.title}</p>
      </div>
      <form onSubmit={submit} noValidate>
        <Card className="space-y-4 p-6">
          <Textarea
            label="Cover letter" required rows={6}
            value={v.cover} onChange={set('cover')} error={err.cover}
            hint="Describe your approach, relevant experience, and why you're the right fit. Min. 50 characters."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Bid amount (PKR)" required type="number" min="0"
              value={v.bid} onChange={set('bid')} error={err.bid}
              hint={
                project.budget_min != null && project.budget_max != null
                  ? `Client budget: ${formatPKR(project.budget_min)} – ${formatPKR(project.budget_max)}`
                  : project.budget != null
                    ? `Client budget: ${formatPKR(project.budget)}`
                    : undefined
              }
            />
            <Input
              label="Estimated completion (days)" required type="number" min="1"
              value={v.days} onChange={set('days')} error={err.days}
              hint={project.deadline ? `Deadline: ${formatDate(project.deadline)}` : undefined}
            />
          </div>
          {portfolioItems.length > 0 && (
            <Select
              label="Attach a portfolio project (optional)"
              value={v.port} onChange={set('port')}
              placeholder="None"
              options={portfolioItems.map((p) => ({ value: p.id, label: p.title }))}
            />
          )}
          <Checkbox
            checked={v.confirm} onChange={set('confirm')} error={err.confirm}
            label="I confirm this proposal is accurate and I can meet the deadline."
          />
        </Card>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => nav(-1)}>Cancel</Button>
          <Button type="submit" loading={busy}>{isEdit ? 'Update proposal' : 'Submit proposal'}</Button>
        </div>
      </form>
    </>
  )
}
