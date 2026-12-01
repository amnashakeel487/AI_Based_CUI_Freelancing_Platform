import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertCircle, Bookmark, Briefcase, Calendar, CheckCircle2,
  ChevronDown, ChevronUp, Clock, DollarSign, ExternalLink,
  Filter, LayoutGrid, Layers, MessageSquare, Search, Sparkles, Star,
  TrendingUp, User, Users, Wrench, X, Zap,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState, Input,
  LoadingState, Modal, Pagination, Select, StatusBadge, cn,
  useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import {
  getCategories, getProject, getProjects,
  getRecommendations, saveProject, unsaveProject,
} from '../../services/projectsService'
import { createBid } from '../../services/bidsService'
import { createDirectConversation } from '../../services/messagesService'
import { getMySkills } from '../../services/skillsService'
import { formatDate, formatPKR } from '../../data/mock'

// ─────────────────────────────────────────────────────────────────────────────
// DEMO DATA  (used when backend is unavailable / empty)
// ─────────────────────────────────────────────────────────────────────────────

const DEMO_PROJECTS = [
  {
    id: 'demo-1',
    title: 'React E-Commerce Website',
    description: 'Build a fully responsive e-commerce website with product listing, cart, checkout, and order confirmation. Must integrate with a provided REST API.',
    requirements: ['Product listing with filters', 'Shopping cart with persistence', 'Responsive on mobile and desktop', 'Clean checkout flow'],
    category: 'Web Development',
    skills: ['React', 'JavaScript', 'Tailwind CSS'],
    budget: 50000,
    budget_min: 40000,
    budget_max: 60000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '3–4 weeks',
    deadline: '2026-12-20',
    posted: '2026-11-18',
    proposals: 7,
    client_name: 'CUI Commerce Society',
    client_rating: 4.7,
    client_verified: true,
    client_projects: 5,
    status: 'open',
    saved: false,
    match_percent: 92,
  },
  {
    id: 'demo-2',
    title: 'Python Machine Learning Prediction System',
    description: 'Develop a machine learning model that predicts student academic performance based on historical data. Needs data preprocessing pipeline and a simple web interface.',
    requirements: ['Data cleaning pipeline', 'Model training with cross-validation', 'REST API endpoint for predictions', 'Simple result dashboard'],
    category: 'AI / Machine Learning',
    skills: ['Python', 'Scikit-learn', 'Pandas'],
    budget: 37500,
    budget_min: 30000,
    budget_max: 45000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '2–3 weeks',
    deadline: '2026-12-15',
    posted: '2026-11-17',
    proposals: 4,
    client_name: 'CS Research Lab',
    client_rating: 4.9,
    client_verified: true,
    client_projects: 8,
    status: 'open',
    saved: false,
    match_percent: 85,
  },
  {
    id: 'demo-3',
    title: 'Flask Backend API Development',
    description: 'Create a RESTful API for a university event management system. Endpoints for user auth, event CRUD, and registration management.',
    requirements: ['JWT authentication', 'Event CRUD endpoints', 'Registration management', 'API documentation'],
    category: 'Backend Development',
    skills: ['Python', 'Flask', 'SQL'],
    budget: 27500,
    budget_min: 20000,
    budget_max: 35000,
    project_type: 'Fixed price',
    experience_level: 'Beginner',
    duration: '2 weeks',
    deadline: '2026-12-10',
    posted: '2026-11-16',
    proposals: 11,
    client_name: 'Events Office',
    client_rating: 4.3,
    client_verified: false,
    client_projects: 2,
    status: 'open',
    saved: true,
    match_percent: 78,
  },
  {
    id: 'demo-4',
    title: 'Responsive UI/UX Website Design',
    description: 'Design and implement the frontend of a student services portal. Focus on accessibility, modern aesthetics, and mobile-first responsive layout.',
    requirements: ['Figma prototype first', 'Desktop and mobile screens', 'Accessibility standards', 'Handoff notes for dev'],
    category: 'UI/UX Design',
    skills: ['Figma', 'UI/UX Design', 'HTML/CSS'],
    budget: 20000,
    budget_min: 15000,
    budget_max: 25000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '1–2 weeks',
    deadline: '2026-12-08',
    posted: '2026-11-15',
    proposals: 9,
    client_name: 'Student Affairs',
    client_rating: 4.5,
    client_verified: true,
    client_projects: 3,
    status: 'open',
    saved: false,
    match_percent: 61,
  },
  {
    id: 'demo-5',
    title: 'Database Management System',
    description: 'Design and implement a normalised PostgreSQL database for a library management system. Includes ER diagram, SQL scripts, and stored procedures.',
    requirements: ['Normalised schema (3NF)', 'ER diagram', 'SQL migration scripts', 'Stored procedures for common queries'],
    category: 'Database Management',
    skills: ['SQL', 'PostgreSQL'],
    budget: 32500,
    budget_min: 25000,
    budget_max: 40000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '3 weeks',
    deadline: '2026-12-18',
    posted: '2026-11-14',
    proposals: 6,
    client_name: 'University Library',
    client_rating: 4.6,
    client_verified: true,
    client_projects: 4,
    status: 'open',
    saved: false,
    match_percent: 73,
  },
]

const DEMO_MY_SKILLS = ['React', 'JavaScript', 'Python', 'Tailwind CSS', 'SQL']

// ─────────────────────────────────────────────────────────────────────────────
// FILTER / SORT CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const ALL_CATEGORIES = [
  'Web Development', 'Frontend Development', 'Backend Development',
  'Full Stack Development', 'Mobile Development', 'AI / Machine Learning',
  'UI/UX Design', 'Database Management', 'Other',
]
const FILTER_SKILLS = ['React','JavaScript','Python','Flask','FastAPI','SQL','Machine Learning','HTML/CSS']
const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Expert']
const SORT_OPTIONS = [
  { value: 'newest',         label: 'Newest First' },
  { value: 'oldest',         label: 'Oldest First' },
  { value: 'budget_low',     label: 'Budget: Low to High' },
  { value: 'budget_high',    label: 'Budget: High to Low' },
  { value: 'deadline',       label: 'Deadline: Soonest' },
]

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function daysLeft(dateStr) {
  if (!dateStr) return null
  return Math.ceil((new Date(dateStr) - new Date()) / 86400000)
}

function matchColor(pct) {
  if (pct >= 85) return 'text-ok bg-emerald-50'
  if (pct >= 65) return 'text-brand bg-brand-pale'
  return 'text-muted bg-slate-100'
}

function applyFilters(projects, filters, sort) {
  let list = [...projects]

  // text search
  if (filters.q.trim()) {
    const q = filters.q.toLowerCase()
    list = list.filter(p =>
      (p.title || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.skills || []).some(s => s.toLowerCase().includes(q)) ||
      (p.category || '').toLowerCase().includes(q)
    )
  }

  // category
  if (filters.category) list = list.filter(p => p.category === filters.category)

  // skill
  if (filters.skill) list = list.filter(p => (p.skills || []).some(s => s.toLowerCase() === filters.skill.toLowerCase()))

  // experience
  if (filters.experience) list = list.filter(p => p.experience_level === filters.experience)

  // budget
  if (filters.min_budget) list = list.filter(p => (p.budget_max ?? p.budget ?? 0) >= Number(filters.min_budget))
  if (filters.max_budget) list = list.filter(p => (p.budget_min ?? p.budget ?? 0) <= Number(filters.max_budget))

  // type
  if (filters.project_type) list = list.filter(p => p.project_type === filters.project_type)

  // deadline
  if (filters.deadline_window === '7')  list = list.filter(p => daysLeft(p.deadline) !== null && daysLeft(p.deadline) <= 7)
  if (filters.deadline_window === '30') list = list.filter(p => daysLeft(p.deadline) !== null && daysLeft(p.deadline) <= 30)

  // sort
  const dateOf = p => String(p.posted || p.created_at || '')
  const minBudgetOf = p => Number(p.budget_min ?? p.budget ?? 0)
  const maxBudgetOf = p => Number(p.budget_max ?? p.budget ?? 0)

  if (sort === 'oldest')           list.sort((a,b) => dateOf(a).localeCompare(dateOf(b)))
  else if (sort === 'budget_low')  list.sort((a,b) => minBudgetOf(a) - minBudgetOf(b))
  else if (sort === 'budget_high') list.sort((a,b) => maxBudgetOf(b) - maxBudgetOf(a))
  else if (sort === 'deadline')    list.sort((a,b) => (a.deadline || '9').localeCompare(b.deadline || '9'))
  else list.sort((a,b) => dateOf(b).localeCompare(dateOf(a)))  // newest

  return list
}

const EMPTY_FILTERS = {
  q: '', category: '', skill: '', experience: '',
  min_budget: '', max_budget: '', project_type: '',
  deadline_window: '',
}

// ─────────────────────────────────────────────────────────────────────────────
// FILTER PANEL
// ─────────────────────────────────────────────────────────────────────────────

function FilterPanel({ filters, onChange, onClear }) {
  const set = k => v => onChange({ ...filters, [k]: v })
  const cb = (field, val) => filters[field] === val ? onChange({ ...filters, [field]: '' }) : onChange({ ...filters, [field]: val })
  const inputCls = 'h-9 w-full rounded-lg border border-line bg-white px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20'

  return (
    <div className="space-y-5 text-sm">
      {/* Category */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy">Category</p>
        <div className="space-y-1">
          {ALL_CATEGORIES.map(c => (
            <button key={c} onClick={() => cb('category', c)}
              className={cn('flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors',
                filters.category === c ? 'bg-brand text-white' : 'text-muted hover:bg-brand-pale hover:text-navy')}>
              <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', filters.category === c ? 'bg-white' : 'bg-muted/40')} />
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Skills */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy">Required Skill</p>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_SKILLS.map(s => (
            <button key={s} onClick={() => cb('skill', s)}
              className={cn('rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
                filters.skill === s ? 'border-brand bg-brand text-white' : 'border-line text-muted hover:border-brand hover:text-brand')}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Budget */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy">Budget (PKR)</p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-muted">Min</label>
            <input type="number" placeholder="e.g. 10000" value={filters.min_budget}
              onChange={e => set('min_budget')(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-muted">Max</label>
            <input type="number" placeholder="e.g. 50000" value={filters.max_budget}
              onChange={e => set('max_budget')(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div className="mt-2 flex gap-2">
          {['Fixed price','Hourly'].map(t => (
            <button key={t} onClick={() => cb('project_type', t)}
              className={cn('rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                filters.project_type === t ? 'border-brand bg-brand text-white' : 'border-line text-muted hover:border-brand hover:text-brand')}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Experience */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy">Experience Level</p>
        <div className="space-y-1">
          {EXPERIENCE_LEVELS.map(lvl => (
            <button key={lvl} onClick={() => cb('experience', lvl)}
              className={cn('flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors',
                filters.experience === lvl ? 'bg-brand text-white' : 'text-muted hover:bg-brand-pale hover:text-navy')}>
              <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', filters.experience === lvl ? 'bg-white' : 'bg-muted/40')} />
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Deadline */}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy">Deadline</p>
        <div className="space-y-1">
          {[{ val: '', label: 'Any deadline' }, { val: '7', label: 'Within 7 days' }, { val: '30', label: 'Within 30 days' }].map(opt => (
            <button key={opt.val} onClick={() => set('deadline_window')(opt.val)}
              className={cn('flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors',
                filters.deadline_window === opt.val ? 'bg-brand text-white' : 'text-muted hover:bg-brand-pale hover:text-navy')}>
              <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', filters.deadline_window === opt.val ? 'bg-white' : 'bg-muted/40')} />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button onClick={onClear}
        className="w-full rounded-lg border border-line py-2 text-sm font-semibold text-muted hover:bg-red-50 hover:text-bad hover:border-bad/30 transition-colors">
        Clear All Filters
      </button>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROPOSAL MODAL
// ─────────────────────────────────────────────────────────────────────────────

function ProposalModal({ open, project, onClose, appliedIds, onApplied }) {
  const toast = useToast()
  const [form, setForm] = useState({ cover: '', budget: '', days: '', notes: '' })
  const [err,  setErr]  = useState({})
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const reset = () => { setForm({ cover: '', budget: '', days: '', notes: '' }); setErr({}); setDone(false); setBusy(false) }
  const close = () => { reset(); onClose() }

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    const x = {}
    if (!form.cover.trim() || form.cover.trim().length < 50) x.cover = 'Write at least 50 characters in your cover letter.'
    if (!form.budget || isNaN(form.budget) || Number(form.budget) <= 0) x.budget = 'Enter a valid budget above zero.'
    const daysNum = Number(form.days)
    if (!form.days.trim() || !Number.isInteger(daysNum) || daysNum < 1) x.days = 'Enter estimated delivery in whole days (at least 1).'
    setErr(x)
    if (Object.keys(x).length) return

    setBusy(true)
    try {
      // Submit proposal to backend
      await createBid({
        project_id: project.id,
        cover_letter: form.cover.trim(),
        amount: Number(form.budget),
        delivery_days: daysNum,
      })
      
      setDone(true)
      onApplied(project.id)
      toast('Proposal submitted successfully!', 'success')
    } catch (error) {
      const msg = error.message || 'Failed to submit proposal.'
      if (msg.includes('already submitted') || msg.includes('duplicate')) {
        toast('You have already submitted a proposal for this project.', 'error')
      } else {
        toast(msg, 'error')
      }
      setBusy(false)
    }
  }

  const inputCls = hasErr => cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20',
    hasErr ? 'border-bad focus:border-bad' : 'border-line focus:border-brand'
  )

  if (!project) return null

  return (
    <Modal open={open} onClose={close} title="Submit Proposal"
      footer={done ? <Button onClick={close}>Close</Button> :
        <><Button variant="outline" onClick={close} disabled={busy}>Cancel</Button>
          <Button type="submit" form="proposal-form" loading={busy}>Submit Proposal</Button></>
      }
    >
      {done ? (
        <div className="py-6 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-ok" />
          <p className="text-lg font-bold text-navy">Proposal Submitted!</p>
          <p className="mt-1 text-sm text-muted">
            Your proposal for <strong>{project.title}</strong> has been submitted. The client will review it and contact you if interested.
          </p>
        </div>
      ) : (
        <form id="proposal-form" onSubmit={submit} noValidate className="space-y-4">
          {/* Project reference */}
          <div className="rounded-lg border border-line bg-page px-3 py-2.5">
            <p className="text-xs text-muted">Applying for:</p>
            <p className="font-bold text-navy">{project.title}</p>
            <p className="text-xs text-muted">Budget: PKR {project.budget_min?.toLocaleString('en-PK')} – {project.budget_max?.toLocaleString('en-PK')}</p>
          </div>

          {/* Cover letter */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-navy">Cover Letter <span className="text-bad">*</span></label>
            <textarea value={form.cover} onChange={set('cover')} rows={5}
              placeholder="Describe your approach, relevant experience, and why you're the right fit. Min. 50 characters."
              className={cn(inputCls(!!err.cover), 'h-auto py-2')} />
            {err.cover && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.cover}</p>}
          </div>

          {/* Budget + days */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-navy">Proposed Budget (PKR) <span className="text-bad">*</span></label>
              <input type="number" value={form.budget} onChange={set('budget')} placeholder="e.g. 45000" className={inputCls(!!err.budget)} />
              {err.budget && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.budget}</p>}
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-navy">Delivery Time (days) <span className="text-bad">*</span></label>
              <input type="number" min="1" step="1" value={form.days} onChange={set('days')} placeholder="e.g. 14" className={inputCls(!!err.days)} />
              {err.days && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{err.days}</p>}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-navy">Additional Notes (optional)</label>
            <textarea value={form.notes} onChange={set('notes')} rows={2}
              placeholder="Any questions or clarifications for the client…"
              className={cn(inputCls(false), 'h-auto py-2')} />
          </div>
        </form>
      )}
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROJECT CARD (rich)
// ─────────────────────────────────────────────────────────────────────────────

function ProjectListCard({ project, mySkillNames, isSaved, onSave, onViewDetails, onApply, hasApplied }) {
  const days      = daysLeft(project.deadline)
  const urgent    = days !== null && days <= 7
  const matchPct  = project.match_percent ?? 0
  const techLimit = 3
  const nav = useNavigate()
  const toast = useToast()
  const [messaging, setMessaging] = useState(false)
  const budgetMin = project.budget_min ?? project.budget ?? 0
  const budgetMax = project.budget_max ?? project.budget ?? 0
  const proposalCount = project.proposals ?? project.proposal_count ?? 0

  const handleMessageClient = async () => {
    if (!project.client_id || String(project.id).startsWith('demo-')) {
      nav('/freelancer/messages')
      return
    }
    setMessaging(true)
    try {
      const conv = await createDirectConversation(project.client_id)
      nav('/freelancer/messages', { state: { conversationId: conv?.id } })
    } catch (e) {
      toast(e.message || 'Could not start conversation.', 'error')
    } finally {
      setMessaging(false)
    }
  }

  return (
    <div className="group flex flex-col gap-4 rounded-xl border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-pale px-2 py-0.5 text-[11px] font-semibold text-brand">{project.category}</span>
            {matchPct > 0 && (
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', matchColor(matchPct))}>
                {matchPct}% match
              </span>
            )}
            {hasApplied && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-ok">
                <CheckCircle2 className="h-3 w-3" /> Applied
              </span>
            )}
          </div>
          <button onClick={() => onViewDetails(project)} className="mt-1.5 block text-left font-bold text-navy hover:text-brand transition-colors">
            {project.title}
          </button>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
            {project.client_name}
            {project.client_verified && (
              <span className="inline-flex items-center gap-0.5 text-brand" title="Verified client">
                <CheckCircle2 className="h-3 w-3 fill-brand text-white" />
              </span>
            )}
            {project.client_rating && (
              <span className="flex items-center gap-0.5">
                <Star className="h-3 w-3 fill-warn text-warn" />
                {project.client_rating.toFixed(1)}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => onSave(project)}
          aria-label={isSaved ? 'Remove bookmark' : 'Save project'}
          aria-pressed={isSaved}
          className={cn('shrink-0 rounded-lg p-2 transition-colors',
            isSaved ? 'text-brand bg-brand-pale' : 'text-muted hover:bg-brand-pale hover:text-brand')}
        >
          <Bookmark className={cn('h-4 w-4', isSaved && 'fill-brand')} />
        </button>
      </div>

      {/* Description */}
      <p className="line-clamp-2 text-sm text-muted">{project.description}</p>

      {/* Skills */}
      <div className="flex flex-wrap gap-1.5">
        {project.skills.slice(0, techLimit).map(s => (
          <span key={s} className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-medium',
            mySkillNames.includes(s.toLowerCase())
              ? 'bg-emerald-50 text-ok border border-ok/20'
              : 'bg-brand-pale text-brand'
          )}>
            {s}
          </span>
        ))}
        {project.skills.length > techLimit && (
          <span className="rounded-full bg-page px-2.5 py-0.5 text-xs text-muted">+{project.skills.length - techLimit}</span>
        )}
      </div>

      {/* Meta grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs text-muted sm:grid-cols-4">
        <div className="flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="font-semibold text-navy">PKR {budgetMin.toLocaleString('en-PK')}–{(budgetMax/1000).toFixed(0)}k</span>
        </div>
        <div className="flex items-center gap-1">
          <Zap className="h-3.5 w-3.5 shrink-0" />{project.experience_level || '—'}
        </div>
        <div className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 shrink-0" />{project.duration || '—'}
        </div>
        <div className={cn('flex items-center gap-1', urgent && 'text-bad')}>
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          {days !== null ? (days <= 0 ? 'Overdue' : `${days}d left`) : '—'}
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{proposalCount} proposals</span>
          <span>{project.project_type}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {project.client_id && (
            <Button size="sm" variant="outline" onClick={handleMessageClient} loading={messaging}>
              <MessageSquare className="h-3.5 w-3.5" />
              Message Client
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => onViewDetails(project)}>View Details</Button>
          <Button size="sm" onClick={() => onApply(project)} disabled={hasApplied}>
            {hasApplied ? 'Applied' : 'Apply Now'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROJECT DETAIL MODAL
// ─────────────────────────────────────────────────────────────────────────────

function ProjectDetailModal({ open, project, onClose, onApply, mySkillNames, hasApplied, isSaved, onSave }) {
  const nav = useNavigate()
  const toast = useToast()
  const [messaging, setMessaging] = useState(false)
  if (!project) return null
  const days = daysLeft(project.deadline)
  const clientName = project.client_name || 'Client'
  const proposalCount = project.proposals ?? project.proposal_count ?? 0

  const handleMessageClient = async () => {
    if (!project.client_id || String(project.id).startsWith('demo-')) {
      nav('/freelancer/messages')
      return
    }
    setMessaging(true)
    try {
      const conv = await createDirectConversation(project.client_id)
      onClose()
      nav('/freelancer/messages', { state: { conversationId: conv?.id } })
    } catch (e) {
      toast(e.message || 'Could not start conversation.', 'error')
    } finally {
      setMessaging(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={project.title}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Back to Projects</Button>
          {project.client_id && (
            <Button variant="outline" onClick={handleMessageClient} loading={messaging}>
              <MessageSquare className="h-4 w-4" />
              Message Client
            </Button>
          )}
          <Button variant="outline" onClick={() => onSave(project)}>
            <Bookmark className={cn('h-4 w-4', isSaved && 'fill-brand')} />
            {isSaved ? 'Saved' : 'Save'}
          </Button>
          <Button onClick={() => { onClose(); onApply(project) }} disabled={hasApplied}>
            {hasApplied ? '✓ Applied' : 'Apply Now'}
          </Button>
        </>
      }
    >
      <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
        {/* Meta chips */}
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-brand-pale px-2.5 py-0.5 text-xs font-semibold text-brand">{project.category}</span>
          <StatusBadge status={project.status} />
          {project.match_percent > 0 && (
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', matchColor(project.match_percent))}>
              {project.match_percent}% match
            </span>
          )}
        </div>

        {/* Description */}
        <div>
          <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Description</h4>
          <p className="text-sm leading-relaxed text-muted">{project.description}</p>
        </div>

        {/* Requirements */}
        {project.requirements?.length > 0 && (
          <div>
            <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Requirements &amp; Deliverables</h4>
            <ul className="space-y-1">
              {project.requirements.map(r => {
                const docMatch = typeof r === 'string' && r.match(/^Requirements document:\s*(.+?)\s*\((https?:\/\/.+)\)$/)
                return (
                  <li key={r} className="flex items-start gap-2 text-sm text-muted">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                    {docMatch ? (
                      <span>
                        Requirements document:{' '}
                        <a
                          href={docMatch[2]}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-brand underline hover:text-brand-dark"
                        >
                          {docMatch[1]}
                        </a>
                      </span>
                    ) : r}
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {/* Skills */}
        <div>
          <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Required Skills</h4>
          <div className="flex flex-wrap gap-1.5">
            {project.skills.map(s => (
              <span key={s} className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-medium',
                mySkillNames.includes(s.toLowerCase())
                  ? 'bg-emerald-50 text-ok border border-ok/20'
                  : 'bg-brand-pale text-brand'
              )}>{s}</span>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-muted">Green = skill you already have</p>
        </div>

        {/* Project details grid */}
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-page p-4 text-sm">
          {[
            ['Budget', `PKR ${(project.budget_min ?? project.budget ?? 0).toLocaleString('en-PK')} – ${(project.budget_max ?? project.budget ?? 0).toLocaleString('en-PK')}`],
            ['Type', project.project_type],
            ['Duration', project.duration || '—'],
            ['Experience', project.experience_level || '—'],
            ['Deadline', project.deadline ? `${formatDate(project.deadline)} (${days !== null ? (days <= 0 ? 'Overdue' : `${days}d left`) : '—'})` : '—'],
            ['Posted', formatDate(project.posted)],
            ['Proposals', proposalCount],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-muted">{k}</p>
              <p className="font-semibold text-navy">{v}</p>
            </div>
          ))}
        </div>

        {/* Client info */}
        <div className="rounded-xl border border-line p-4">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Client</h4>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy font-bold text-sm text-white">
              {clientName.split(' ').map(w=>w[0]).slice(0,2).join('')}
            </span>
            <div>
              <p className="font-semibold text-navy">{clientName}
                {project.client_verified && <CheckCircle2 className="ml-1 inline h-3.5 w-3.5 fill-brand text-white" />}
              </p>
              <p className="flex items-center gap-2 text-xs text-muted">
                {project.client_rating && <><Star className="h-3 w-3 fill-warn text-warn" />{project.client_rating} rating</>}
                <span>·</span>{project.client_projects} projects posted
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// BROWSE PROJECTS (main export)
// ─────────────────────────────────────────────────────────────────────────────

export function BrowseProjects() {
  const [searchParams] = useSearchParams()

  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, q: searchParams.get('q') || '' })
  const [sort,    setSort]    = useState('newest')
  const [saved,   setSaved]   = useState(() => {
    const seed = {}
    DEMO_PROJECTS.forEach(p => { if (p.saved) seed[p.id] = true })
    return seed
  })
  const [applied,     setApplied]    = useState({})
  const [filterOpen,  setFilterOpen] = useState(false)
  const [viewProject, setViewProject] = useState(null)
  const [applyProject,setApplyProject]= useState(null)

  // Render demo data immediately — no async loading on first render
  // Backend data is loaded in background and merged if available
  const [allProjects, setAllProjects]   = useState([])
  const [mySkillNames, setMySkillNames] = useState([])
  const [loading, setLoading] = useState(true)

  // Load real backend data - NO demo data fallback
  useEffect(() => {
    setLoading(true)
    Promise.all([
      getProjects({ page_size: 50 }),
      getMySkills()
    ])
      .then(([projectsData, skills]) => {
        // Set projects from backend (empty array if no projects)
        setAllProjects(projectsData?.items || [])
        
        // Set skills from backend
        if (Array.isArray(skills) && skills.length > 0) {
          setMySkillNames(skills.map(s => (s.name || '').toLowerCase()))
        }
      })
      .catch(err => {
        console.error('Failed to load projects:', err)
        // On error, keep empty - don't show demo data
      })
      .finally(() => setLoading(false))
  // Run once on mount only
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = useMemo(
    () => applyFilters(allProjects, filters, sort),
    [allProjects, filters, sort]
  )

  const total         = allProjects.length
  const matching      = allProjects.filter(p => (p.match_percent ?? 0) >= 70).length
  const recentlyCutoff = new Date()
  recentlyCutoff.setDate(recentlyCutoff.getDate() - 3)
  const recentCount   = allProjects.filter(p => p.posted && new Date(p.posted) >= recentlyCutoff).length

  const isSaved    = p => !!(saved[p.id])
  const hasApplied = p => !!(applied[p.id])

  const toggleSave = p => {
    setSaved(prev => ({ ...prev, [p.id]: !prev[p.id] }))
    if (!p.id.startsWith('demo-')) {
      if (saved[p.id]) unsaveProject(p.id).catch(() => {})
      else             saveProject(p.id).catch(() => {})
    }
  }

  const handleApplied = id => setApplied(prev => ({ ...prev, [id]: true }))
  const clearFilters  = ()  => { setFilters(EMPTY_FILTERS); setSort('newest') }

  const hasActiveFilters = Object.values(filters).some(v => v !== '') || sort !== 'newest'

  return (
    <div className="animate-rise space-y-5">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Find Projects</h1>
        <p className="mt-1 text-sm text-muted">Discover opportunities that match your skills and expertise.</p>
      </div>

      {/* Search bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={filters.q}
            onChange={e => setFilters(f => ({ ...f, q: e.target.value }))}
            placeholder="Search projects by title, skills, or keywords…"
            className="h-11 w-full rounded-xl border border-line bg-white pl-10 pr-4 text-sm shadow-card focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {filters.q && (
            <button onClick={() => setFilters(f => ({ ...f, q: '' }))}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {/* Mobile filter toggle */}
        <button onClick={() => setFilterOpen(o => !o)}
          className={cn('flex items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors lg:hidden',
            filterOpen ? 'border-brand bg-brand text-white' : 'border-line bg-white text-muted hover:bg-brand-pale')}>
          <Filter className="h-4 w-4" /> Filters
          {hasActiveFilters && <span className="rounded-full bg-bad px-1.5 text-[10px] text-white">!</span>}
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: LayoutGrid,  label: 'Available Projects',          value: total,         note: 'Open for proposals' },
          { icon: TrendingUp,  label: 'Matching Your Skills',         value: matching,      note: '70%+ skill overlap' },
          { icon: Zap,         label: 'Recently Posted',             value: recentCount,   note: 'Last 3 days' },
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

      {/* Main layout: sidebar + listing */}
      <div className="flex gap-6">

        {/* Filter panel — desktop sidebar */}
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-20 rounded-xl border border-line bg-white p-4 shadow-card">
            <p className="mb-3 text-sm font-bold text-navy">Filters</p>
            <FilterPanel filters={filters} onChange={setFilters} onClear={clearFilters} />
          </div>
        </aside>

        {/* Mobile filter panel */}
        {filterOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setFilterOpen(false)} />
            <div className="relative ml-auto h-full w-72 overflow-y-auto bg-white p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <p className="font-bold text-navy">Filters</p>
                <button onClick={() => setFilterOpen(false)}>
                  <X className="h-5 w-5 text-muted" />
                </button>
              </div>
              <FilterPanel filters={filters} onChange={setFilters} onClear={() => { clearFilters(); setFilterOpen(false) }} />
            </div>
          </div>
        )}

        {/* Listing column */}
        <div className="min-w-0 flex-1 space-y-4">
          {/* Sort + count bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <strong className="text-navy">{filtered.length}</strong> project{filtered.length !== 1 ? 's' : ''} found
              {hasActiveFilters && (
                <button onClick={clearFilters} className="ml-2 text-brand underline hover:no-underline">Clear filters</button>
              )}
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Sort:</span>
              <select value={sort} onChange={e => setSort(e.target.value)}
                className="h-8 rounded-lg border border-line bg-white px-2 text-sm text-navy focus:border-brand focus:outline-none">
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Project cards */}
          {loading ? (
            <LoadingState label="Loading projects from database..." />
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-white py-14 text-center">
              <Search className="mb-3 h-8 w-8 text-muted/40" />
              <p className="font-bold text-navy">No projects found</p>
              <p className="mt-1 max-w-xs text-sm text-muted">
                Try changing your search or filters to discover more opportunities.
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>Clear Filters</Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map(p => (
                <ProjectListCard
                  key={p.id}
                  project={p}
                  mySkillNames={mySkillNames}
                  isSaved={isSaved(p)}
                  onSave={toggleSave}
                  onViewDetails={setViewProject}
                  onApply={setApplyProject}
                  hasApplied={hasApplied(p)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail modal */}
      <ProjectDetailModal
        open={!!viewProject}
        project={viewProject}
        onClose={() => setViewProject(null)}
        onApply={p => { setViewProject(null); setApplyProject(p) }}
        mySkillNames={mySkillNames}
        hasApplied={viewProject ? hasApplied(viewProject) : false}
        isSaved={viewProject ? isSaved(viewProject) : false}
        onSave={toggleSave}
      />

      {/* Proposal modal */}
      <ProposalModal
        open={!!applyProject}
        project={applyProject}
        onClose={() => setApplyProject(null)}
        appliedIds={applied}
        onApplied={handleApplied}
      />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// PROJECT DETAILS PAGE  (route: /freelancer/projects/:id)
// ─────────────────────────────────────────────────────────────────────────────

export function ProjectDetails() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { data: p, loading, error, reload } = useAsync(() => getProject(id).catch(() => null), [id])
  const fetchSkillsPD = useCallback(() => getMySkills().catch(() => []), [])
  const { data: mySkills } = useAsync(fetchSkillsPD)

  const [savedOverride, setSavedOverride] = useState(null)
  const [applyOpen, setApplyOpen]         = useState(false)
  const [applied, setApplied]             = useState(false)
  const [messaging, setMessaging]         = useState(false)

  const project      = p ?? DEMO_PROJECTS.find(d => d.id === id)
  const skillsList   = Array.isArray(mySkills) ? mySkills : []
  const mySkillNames = (skillsList.length > 0 ? skillsList.map(s => s.name) : DEMO_MY_SKILLS).map(s => s.toLowerCase())
  const isSaved      = savedOverride !== null ? savedOverride : project?.saved ?? false

  const handleMessageClient = async () => {
    if (!project?.client_id || String(project.id).startsWith('demo-')) {
      nav('/freelancer/messages')
      return
    }
    setMessaging(true)
    try {
      const conv = await createDirectConversation(project.client_id)
      nav('/freelancer/messages', { state: { conversationId: conv?.id } })
    } catch (e) {
      toast(e.message || 'Could not start conversation.', 'error')
    } finally {
      setMessaging(false)
    }
  }

  const toggleSave = async () => {
    setSavedOverride(!isSaved)
    if (project && !project.id.startsWith('demo-')) {
      try { isSaved ? await unsaveProject(id) : await saveProject(id) }
      catch { setSavedOverride(isSaved) }
    }
  }

  if (loading && !project) return (
    <div className="space-y-5">
      <div className="h-7 w-48 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {[0,1].map(i => <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
        <div className="space-y-4">
          {[0,1].map(i => <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100" />)}
        </div>
      </div>
    </div>
  )

  if (error && !project) return <ErrorState title="Could not load project" text={error?.message} onRetry={reload} />
  if (!project) return <ErrorState title="Project not found" text="It may have been removed." />

  const days = daysLeft(project.deadline)

  return (
    <div className="animate-rise">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/freelancer/projects" className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
            ← Back to Projects
          </Link>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">{project.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-pale px-2.5 py-0.5 text-xs font-semibold text-brand">{project.category}</span>
            <StatusBadge status={project.status ?? 'open'} />
            {(project.match_percent ?? 0) > 0 && (
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', matchColor(project.match_percent ?? 0))}>
                {project.match_percent}% match
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {project.client_id && (
            <Button variant="outline" onClick={handleMessageClient} loading={messaging}>
              <MessageSquare className="h-4 w-4" />
              Message Client
            </Button>
          )}
          <Button variant="outline" onClick={toggleSave} aria-pressed={isSaved}>
            <Bookmark className={cn('h-4 w-4', isSaved && 'fill-brand')} />
            {isSaved ? 'Saved' : 'Save'}
          </Button>
          {(project.status === 'open' || !project.status) && (
            <Button onClick={() => setApplyOpen(true)} disabled={applied}>
              {applied ? '✓ Applied' : 'Apply Now'}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: description + requirements + skills */}
        <div className="space-y-5 lg:col-span-2">
          <Card className="p-6">
            <h2 className="mb-2 font-bold text-navy">Project Description</h2>
            <p className="text-sm leading-relaxed text-muted">{project.description}</p>

            {project.requirements?.length > 0 && (
              <>
                <h2 className="mt-5 mb-2 font-bold text-navy">Requirements &amp; Deliverables</h2>
                <ul className="space-y-1.5">
                  {project.requirements.map(r => (
                    <li key={r} className="flex items-start gap-2 text-sm text-muted">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />{r}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {project.skills?.length > 0 && (
              <>
                <h2 className="mt-5 mb-2 font-bold text-navy">Required Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {project.skills.map(s => (
                    <span key={s} className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-medium',
                      mySkillNames.includes(s.toLowerCase())
                        ? 'bg-emerald-50 text-ok border border-ok/20'
                        : 'bg-brand-pale text-brand'
                    )}>{s}</span>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-muted">Green = skill you already have</p>
              </>
            )}
          </Card>

          {/* Application status */}
          {applied && (
            <div className="flex items-center gap-3 rounded-xl border border-ok/30 bg-emerald-50 px-4 py-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-ok" />
              <div>
                <p className="font-semibold text-navy">Proposal submitted (demo)</p>
                <p className="text-xs text-muted">Your proposal has been recorded in this session. No data was sent to the backend.</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: project meta + client */}
        <aside className="space-y-4">
          <Card className="p-5">
            <h3 className="mb-3 font-bold text-navy">Project Details</h3>
            <dl className="space-y-2.5 text-sm">
              {[
                ['Budget',       `PKR ${(project.budget_min ?? project.budget)?.toLocaleString('en-PK')} – ${(project.budget_max ?? project.budget)?.toLocaleString('en-PK')}`],
                ['Type',         project.project_type ?? 'Fixed price'],
                ['Duration',     project.duration ?? '—'],
                ['Experience',   project.experience_level ?? '—'],
                ['Deadline',     project.deadline ? `${formatDate(project.deadline)} (${days !== null ? (days <= 0 ? 'Overdue' : `${days}d left`) : '—'})` : '—'],
                ['Posted',       project.posted ? formatDate(project.posted) : '—'],
                ['Proposals',    `${project.proposals ?? project.proposal_count ?? 0} submitted`],
              ].map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-semibold text-navy">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 font-bold text-navy">About the Client</h3>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                {(project.client_name ?? 'C').split(' ').map(w=>w[0]).slice(0,2).join('')}
              </span>
              <div>
                <p className="font-semibold text-navy">
                  {project.client_name ?? 'CUI Client'}
                  {project.client_verified && <CheckCircle2 className="ml-1 inline h-3.5 w-3.5 fill-brand text-white" />}
                </p>
                {project.client_rating != null && (
                  <p className="flex items-center gap-1 text-xs text-muted">
                    <Star className="h-3 w-3 fill-warn text-warn" />{project.client_rating.toFixed(1)} rating
                    {project.client_projects && <span>· {project.client_projects} projects</span>}
                  </p>
                )}
              </div>
            </div>
          </Card>
        </aside>
      </div>

      <ProposalModal
        open={applyOpen}
        project={project}
        onClose={() => setApplyOpen(false)}
        appliedIds={applied ? { [project.id]: true } : {}}
        onApplied={() => setApplied(true)}
      />
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// RECOMMENDATIONS  — AI Recommendations page
// Route: /freelancer/recommendations
// ─────────────────────────────────────────────────────────────────────────────

// ── Demo data for Recommendations (separated from BrowseProjects demo data) ──

const REC_MY_SKILLS = ['React', 'JavaScript', 'Python', 'SQL', 'Tailwind CSS']
const REC_SUGGESTED = ['TypeScript', 'Next.js', 'Docker', 'FastAPI', 'PostgreSQL']

const REC_PROJECTS = [
  {
    id: 'rec-1',
    title: 'Full Stack E-Commerce Application',
    description: 'Build a scalable e-commerce platform with authentication, product catalog, cart, payment integration, and an admin dashboard.',
    requirements: ['User authentication', 'Product management', 'Cart & checkout', 'Admin panel', 'REST API'],
    category: 'Full Stack Development',
    skills: ['React', 'JavaScript', 'Python', 'SQL'],
    budget_min: 55000, budget_max: 80000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '4–5 weeks',
    deadline: '2026-12-25',
    posted: '2026-11-20',
    proposals: 5,
    client_name: 'Digital Commerce Society',
    client_rating: 4.8, client_verified: true, client_projects: 6,
    status: 'open', saved: false,
    match_percent: 96,
    matched_skills: ['React', 'JavaScript', 'Python', 'SQL'],
    missing_skills: [],
    reason: 'All 4 required skills match your profile at Advanced or Intermediate level. Your portfolio includes similar full-stack web projects.',
  },
  {
    id: 'rec-2',
    title: 'AI-Based Student Performance Prediction',
    description: 'Develop a machine learning pipeline that predicts student academic outcomes from historical attendance, grades, and activity data.',
    requirements: ['Data preprocessing', 'Model training', 'REST API for predictions', 'Result visualisation'],
    category: 'AI / Machine Learning',
    skills: ['Python', 'Machine Learning', 'Pandas', 'Scikit-learn'],
    budget_min: 40000, budget_max: 60000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '3–4 weeks',
    deadline: '2026-12-18',
    posted: '2026-11-19',
    proposals: 3,
    client_name: 'CS Research Lab',
    client_rating: 4.9, client_verified: true, client_projects: 9,
    status: 'open', saved: false,
    match_percent: 91,
    matched_skills: ['Python', 'Pandas'],
    missing_skills: ['Machine Learning', 'Scikit-learn'],
    reason: 'You have Python and data-handling skills. Adding Scikit-learn and ML fundamentals would make you a perfect fit.',
  },
  {
    id: 'rec-3',
    title: 'REST API Development with FastAPI',
    description: 'Create a production-ready REST API for a university resource booking system with JWT authentication and OpenAPI documentation.',
    requirements: ['JWT auth', 'CRUD endpoints', 'PostgreSQL integration', 'OpenAPI docs', 'Unit tests'],
    category: 'Backend Development',
    skills: ['Python', 'FastAPI', 'PostgreSQL'],
    budget_min: 30000, budget_max: 45000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '2–3 weeks',
    deadline: '2026-12-15',
    posted: '2026-11-18',
    proposals: 8,
    client_name: 'Academic Services Office',
    client_rating: 4.6, client_verified: true, client_projects: 4,
    status: 'open', saved: true,
    match_percent: 87,
    matched_skills: ['Python'],
    missing_skills: ['FastAPI', 'PostgreSQL'],
    reason: 'Your Python experience is directly relevant. Learning FastAPI (a Python framework) would take you from 87% to a perfect match.',
  },
  {
    id: 'rec-4',
    title: 'University Management System',
    description: 'Develop a comprehensive university management system covering student enrollment, timetable management, grades, and faculty portal.',
    requirements: ['Role-based access', 'Student & faculty portals', 'Timetable module', 'Grade management', 'Reports'],
    category: 'Full Stack Development',
    skills: ['React', 'Python', 'SQL', 'Database Design'],
    budget_min: 70000, budget_max: 100000,
    project_type: 'Fixed price',
    experience_level: 'Expert',
    duration: '6–8 weeks',
    deadline: '2027-01-10',
    posted: '2026-11-17',
    proposals: 4,
    client_name: 'University IT Department',
    client_rating: 4.7, client_verified: true, client_projects: 11,
    status: 'open', saved: false,
    match_percent: 82,
    matched_skills: ['React', 'Python', 'SQL'],
    missing_skills: ['Database Design'],
    reason: '3 of 4 required skills match. This is a large project — adding Database Design knowledge would strengthen your proposal.',
  },
  {
    id: 'rec-5',
    title: 'Interactive Data Analysis Dashboard',
    description: 'Build an interactive web dashboard that visualises university research data with filterable charts, export functionality, and scheduled reporting.',
    requirements: ['Data ingestion pipeline', 'Interactive charts', 'Filter & search', 'PDF/CSV export', 'Scheduled reports'],
    category: 'Data Analysis',
    skills: ['Python', 'Pandas', 'JavaScript'],
    budget_min: 35000, budget_max: 50000,
    project_type: 'Fixed price',
    experience_level: 'Intermediate',
    duration: '3 weeks',
    deadline: '2026-12-20',
    posted: '2026-11-16',
    proposals: 6,
    client_name: 'Research & Analytics Cell',
    client_rating: 4.5, client_verified: false, client_projects: 3,
    status: 'open', saved: false,
    match_percent: 76,
    matched_skills: ['Python', 'JavaScript'],
    missing_skills: ['Pandas'],
    reason: 'Python and JavaScript match well. Adding Pandas (a Python library) would directly address the remaining gap.',
  },
]

// ── Match label helper ──
function matchLabel(pct) {
  if (pct >= 90) return { label: 'Excellent Match', cls: 'bg-emerald-50 text-ok border-ok/20' }
  if (pct >= 80) return { label: 'Good Match',      cls: 'bg-brand-pale text-brand border-brand/20' }
  return               { label: 'Partial Match',    cls: 'bg-amber-50 text-warn border-warn/20' }
}

// ── Circular match badge ──
function MatchRing({ pct }) {
  const { label, cls } = matchLabel(pct)
  const r = 22, circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  const color = pct >= 90 ? '#10B981' : pct >= 80 ? '#1769E8' : '#F59E0B'
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative h-14 w-14">
        <svg className="h-14 w-14 -rotate-90" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r={r} fill="none" stroke="#D6E5FA" strokeWidth="4" />
          <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="4"
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-navy">
          {pct}%
        </span>
      </div>
      <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-bold', cls)}>{label}</span>
    </div>
  )
}

// ── Recommendation card ──
function RecCard({ project, mySkills, isSaved, onSave, onViewDetails, onApply, hasApplied }) {
  const days     = daysLeft(project.deadline)
  const urgent   = days !== null && days <= 7
  const myLower  = mySkills.map(s => s.toLowerCase())
  const { label, cls } = matchLabel(project.match_percent)

  return (
    <div className="group flex flex-col gap-4 rounded-xl border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-md">
      {/* Header: match ring + meta */}
      <div className="flex items-start gap-4">
        <MatchRing pct={project.match_percent} />
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-brand-pale px-2 py-0.5 text-[11px] font-semibold text-brand">{project.category}</span>
            {hasApplied && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-ok">
                <CheckCircle2 className="h-3 w-3" /> Applied
              </span>
            )}
          </div>
          <button onClick={() => onViewDetails(project)}
            className="block text-left font-bold text-navy hover:text-brand transition-colors leading-snug">
            {project.title}
          </button>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
            {project.client_name}
            {project.client_verified && <CheckCircle2 className="h-3 w-3 fill-brand text-white" title="Verified" />}
            {project.client_rating && (
              <span className="flex items-center gap-0.5">
                <Star className="h-3 w-3 fill-warn text-warn" />{project.client_rating}
              </span>
            )}
          </p>
        </div>
        <button onClick={() => onSave(project)} aria-pressed={isSaved}
          className={cn('shrink-0 rounded-lg p-1.5 transition-colors',
            isSaved ? 'bg-brand-pale text-brand' : 'text-muted hover:bg-brand-pale hover:text-brand')}>
          <Bookmark className={cn('h-4 w-4', isSaved && 'fill-brand')} />
        </button>
      </div>

      {/* Description */}
      <p className="line-clamp-2 text-sm text-muted">{project.description}</p>

      {/* Matched / Missing skills */}
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-ok">✓ Matched Skills</p>
          <div className="flex flex-wrap gap-1">
            {project.matched_skills.length
              ? project.matched_skills.map(s => (
                <span key={s} className="rounded-full bg-emerald-50 border border-ok/20 px-2 py-0.5 text-xs font-medium text-ok">{s}</span>
              ))
              : <span className="text-xs text-muted">None yet</span>}
          </div>
        </div>
        <div>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">✗ Missing Skills</p>
          <div className="flex flex-wrap gap-1">
            {project.missing_skills.length
              ? project.missing_skills.map(s => (
                <span key={s} className="rounded-full bg-amber-50 border border-warn/20 px-2 py-0.5 text-xs font-medium text-warn">{s}</span>
              ))
              : <span className="text-xs text-ok font-semibold">All skills matched!</span>}
          </div>
        </div>
      </div>

      {/* Why recommended */}
      <div className="rounded-lg bg-page px-3 py-2 text-xs text-muted border border-line">
        <span className="font-semibold text-navy">Why recommended: </span>{project.reason}
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-muted">
        <span className="flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 text-brand" />
          <span className="font-semibold text-navy">PKR {(project.budget_min/1000).toFixed(0)}k–{(project.budget_max/1000).toFixed(0)}k</span>
        </span>
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{project.duration}</span>
        <span className={cn('flex items-center gap-1', urgent && 'text-bad font-semibold')}>
          <Calendar className="h-3.5 w-3.5" />
          {days !== null ? (days <= 0 ? 'Overdue' : `${days}d left`) : '—'}
        </span>
        <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{project.proposals} proposals</span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => onViewDetails(project)} className="flex-1">
          View Details
        </Button>
        <Button size="sm" onClick={() => onApply(project)} disabled={hasApplied} className="flex-1">
          {hasApplied ? '✓ Applied' : 'Apply Now'}
        </Button>
      </div>
    </div>
  )
}

// ── Recommendation detail modal (extends ProjectDetailModal with match explanation) ──
function RecDetailModal({ open, project, onClose, onApply, hasApplied, isSaved, onSave }) {
  if (!project) return null
  const days = daysLeft(project.deadline)
  const { label, cls } = matchLabel(project.match_percent)

  return (
    <Modal open={open} onClose={onClose} title={project.title}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button variant="outline" onClick={() => onSave(project)}>
            <Bookmark className={cn('h-4 w-4', isSaved && 'fill-brand')} />
            {isSaved ? 'Saved' : 'Save'}
          </Button>
          <Button onClick={() => { onClose(); onApply(project) }} disabled={hasApplied}>
            {hasApplied ? '✓ Applied' : 'Apply Now'}
          </Button>
        </>
      }
    >
      <div className="max-h-[72vh] space-y-5 overflow-y-auto pr-1">
        {/* Match header */}
        <div className="flex items-center gap-4 rounded-xl bg-page p-4">
          <MatchRing pct={project.match_percent} />
          <div>
            <p className="text-xs text-muted">AI Match Score</p>
            <p className="text-xl font-extrabold text-navy">{project.match_percent}%</p>
            <span className={cn('rounded-full border px-2 py-0.5 text-xs font-bold', cls)}>{label}</span>
          </div>
        </div>

        {/* Match breakdown */}
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-navy">Why This Project Is Recommended</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-ok/20 bg-emerald-50 p-3">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ok">Matched Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {project.matched_skills.length
                  ? project.matched_skills.map(s => (
                    <span key={s} className="rounded-full bg-white border border-ok/30 px-2.5 py-0.5 text-xs font-semibold text-ok">{s}</span>
                  ))
                  : <span className="text-xs text-muted">None yet</span>}
              </div>
            </div>
            <div className="rounded-lg border border-warn/20 bg-amber-50 p-3">
              <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-warn">Missing Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {project.missing_skills.length
                  ? project.missing_skills.map(s => (
                    <span key={s} className="rounded-full bg-white border border-warn/30 px-2.5 py-0.5 text-xs font-semibold text-warn">{s}</span>
                  ))
                  : <span className="text-xs font-semibold text-ok">All skills matched!</span>}
              </div>
            </div>
          </div>
          <div className="rounded-lg border border-line bg-white p-3 text-sm text-muted">
            <span className="font-semibold text-navy">Explanation: </span>{project.reason}
          </div>
        </div>

        {/* Description */}
        <div>
          <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Description</h4>
          <p className="text-sm leading-relaxed text-muted">{project.description}</p>
        </div>

        {/* Requirements */}
        {project.requirements?.length > 0 && (
          <div>
            <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Deliverables</h4>
            <ul className="space-y-1">
              {project.requirements.map(r => (
                <li key={r} className="flex items-start gap-2 text-sm text-muted">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />{r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Project meta grid */}
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-page p-4 text-sm">
          {[
            ['Budget',     `PKR ${project.budget_min?.toLocaleString('en-PK')} – ${project.budget_max?.toLocaleString('en-PK')}`],
            ['Duration',   project.duration],
            ['Experience', project.experience_level],
            ['Deadline',   project.deadline ? `${formatDate(project.deadline)} (${days !== null ? (days <= 0 ? 'Overdue' : `${days}d left`) : '—'})` : '—'],
            ['Proposals',  project.proposals],
            ['Type',       project.project_type],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-muted">{k}</p>
              <p className="font-semibold text-navy">{v}</p>
            </div>
          ))}
        </div>

        {/* Client */}
        <div className="rounded-xl border border-line p-4">
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Client</h4>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
              {project.client_name.split(' ').map(w => w[0]).slice(0, 2).join('')}
            </span>
            <div>
              <p className="font-semibold text-navy">
                {project.client_name}
                {project.client_verified && <CheckCircle2 className="ml-1 inline h-3.5 w-3.5 fill-brand text-white" />}
              </p>
              <p className="flex items-center gap-2 text-xs text-muted">
                {project.client_rating && <><Star className="h-3 w-3 fill-warn text-warn" />{project.client_rating} rating</>}
                <span>·</span>{project.client_projects} projects
              </p>
            </div>
          </div>
        </div>

        <p className="rounded-lg border border-dashed border-warn/60 bg-amber-50 px-3 py-2 text-xs text-amber-700">
          Demo data — match scores are illustrative. Real scores will be calculated by the Python recommendation engine after integration.
        </p>
      </div>
    </Modal>
  )
}

// ── Main Recommendations export ──
export function Recommendations() {
  const [category,  setCategory]  = useState('All Categories')
  const [minMatch,  setMinMatch]  = useState(0)
  const [budgetBand,setBudgetBand]= useState('any')
  const [experience,setExperience]= useState('')
  const [sortBy,    setSortBy]    = useState('match_desc')
  const [saved,     setSaved]     = useState({ 'rec-3': true })
  const [applied,   setApplied]   = useState({})
  const [viewRec,   setViewRec]   = useState(null)
  const [applyRec,  setApplyRec]  = useState(null)
  const toast = useToast()

  // Load recommendations from backend
  const { data: rawRecs, loading, error, reload } = useAsync(() => getRecommendations())
  const [allRecs, setAllRecs] = useState([])
  const [mySkills, setMySkills] = useState(REC_MY_SKILLS)

  // Update recommendations when backend data loads
  useEffect(() => {
    if (rawRecs?.items?.length > 0) {
      setAllRecs(rawRecs.items)
    } else if (rawRecs && rawRecs.length > 0) {
      setAllRecs(rawRecs)
    } else if (!loading && !rawRecs) {
      // Fallback to demo data if backend returns empty
      setAllRecs(REC_PROJECTS)
    }
  }, [rawRecs, loading])

  // Load user skills
  useEffect(() => {
    getMySkills()
      .then(skills => {
        if (Array.isArray(skills) && skills.length > 0) {
          setMySkills(skills.map(s => s.name))
        }
      })
      .catch(() => {/* keep demo skills */})
  }, [])

  // ── filter + sort ──
  const filtered = useMemo(() => {
    let list = [...allRecs]
    if (category !== 'All Categories') list = list.filter(p => p.category === category)
    if (minMatch > 0) list = list.filter(p => (p.match_percent ?? p.match_score ?? 0) >= minMatch)
    if (budgetBand === 'under20')  list = list.filter(p => (p.budget_max ?? p.budget ?? 0) < 20000)
    if (budgetBand === '20to50')   list = list.filter(p => (p.budget_min ?? p.budget ?? 0) >= 20000 && (p.budget_max ?? p.budget ?? 0) <= 50000)
    if (budgetBand === 'above50')  list = list.filter(p => (p.budget_min ?? p.budget ?? 0) > 50000)
    if (experience) list = list.filter(p => p.experience_level === experience)

    const getMatch = p => p.match_percent ?? p.match_score ?? 0
    if (sortBy === 'match_desc')  list.sort((a, b) => getMatch(b) - getMatch(a))
    if (sortBy === 'match_asc')   list.sort((a, b) => getMatch(a) - getMatch(b))
    if (sortBy === 'newest')      list.sort((a, b) => (b.posted ?? b.created_at ?? '').localeCompare(a.posted ?? a.created_at ?? ''))
    if (sortBy === 'budget_high') list.sort((a, b) => (b.budget_max ?? b.budget ?? 0) - (a.budget_max ?? a.budget ?? 0))
    return list
  }, [allRecs, category, minMatch, budgetBand, experience, sortBy])

  // ── stats ──
  const profileScore  = allRecs.length > 0 ? Math.round(allRecs.reduce((a, p) => a + (p.match_percent ?? p.match_score ?? 0), 0) / allRecs.length) : 0
  const highMatch     = allRecs.filter(p => (p.match_percent ?? p.match_score ?? 0) >= 85).length
  const allSkills     = [...new Set(allRecs.flatMap(p => p.skills ?? []))]
  const coveredSkills = allSkills.filter(s => mySkills.map(x => x.toLowerCase()).includes(s.toLowerCase()))
  const coveragePct   = allSkills.length > 0 ? Math.round((coveredSkills.length / allSkills.length) * 100) : 0

  const isSaved    = p => !!(saved[p.id])
  const hasApplied = p => !!(applied[p.id])

  const toggleSave = p => {
    setSaved(prev => ({ ...prev, [p.id]: !prev[p.id] }))
    if (!p.id.startsWith('rec-') && !p.id.startsWith('demo-')) {
      if (saved[p.id]) unsaveProject(p.id).catch(() => {})
      else             saveProject(p.id).catch(() => {})
    }
  }

  const handleApplied = id => {
    setApplied(prev => ({ ...prev, [id]: true }))
    toast('Proposal submitted successfully!', 'success')
  }

  const handleRefresh = () => {
    reload()
    toast('Recommendations refreshed.', 'info')
  }

  const clearFilters = () => { setCategory('All Categories'); setMinMatch(0); setBudgetBand('any'); setExperience(''); setSortBy('match_desc') }
  const hasFilters = category !== 'All Categories' || minMatch > 0 || budgetBand !== 'any' || experience !== ''

  const selectCls = 'h-9 rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20'

  if (loading) return (
    <div className="animate-rise space-y-6">
      <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0,1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="space-y-4">
        {[0,1,2].map(i => <div key={i} className="h-56 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  )

  if (error) return (
    <ErrorState 
      title="Could not load recommendations" 
      text={error.message || 'Unable to fetch AI recommendations'} 
      onRetry={reload} 
    />
  )

  return (
    <div className="animate-rise space-y-6">

      {/* ── Page header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-navy">AI Project Recommendations</h1>
            <p className="mt-0.5 text-sm text-muted">
              Discover opportunities selected according to your skills, experience and professional profile.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden rounded-full border border-line bg-white px-3 py-1 text-xs text-muted sm:inline">
            Updated just now
          </span>
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <Sparkles className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button size="sm" to="/freelancer/projects">
            Browse All Projects
          </Button>
        </div>
      </div>

      {/* ── AI Info banner ── */}
      {allRecs.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-brand/40 bg-brand-pale/60 px-4 py-3 text-sm text-brand">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <span className="font-bold">AI-powered recommendations.</span>{' '}
            Projects are ranked based on your skills, experience, and profile completion using our recommendation engine.
          </div>
        </div>
      )}

      {/* ── Overview stats ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Sparkles,    label: 'Profile Match Score',       value: `${profileScore}%`, note: 'Average match across recommendations' },
          { icon: Layers,      label: 'Recommended Projects',      value: allRecs.length, note: 'Matching your profile' },
          { icon: TrendingUp,  label: 'High Match (85%+)',         value: highMatch,            note: 'Excellent or Good match' },
          { icon: Zap,         label: 'Skills Coverage',           value: `${coveragePct}%`,    note: `${coveredSkills.length}/${allSkills.length} required skills` },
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

      {/* ── Filters + sort bar ── */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white p-4 shadow-card">
        <div className="flex items-center gap-1.5 text-xs font-bold text-navy">
          <Filter className="h-3.5 w-3.5" /> Filters:
        </div>

        {/* Category */}
        <select value={category} onChange={e => setCategory(e.target.value)} className={selectCls}>
          {['All Categories','Web Development','Backend Development','Full Stack Development','AI / Machine Learning','Data Analysis','Other'].map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>

        {/* Min match */}
        <select value={minMatch} onChange={e => setMinMatch(Number(e.target.value))} className={selectCls}>
          <option value={0}>All Matches</option>
          <option value={90}>90%+</option>
          <option value={80}>80%+</option>
          <option value={70}>70%+</option>
        </select>

        {/* Budget */}
        <select value={budgetBand} onChange={e => setBudgetBand(e.target.value)} className={selectCls}>
          <option value="any">Any Budget</option>
          <option value="under20">Under PKR 20k</option>
          <option value="20to50">PKR 20k–50k</option>
          <option value="above50">Above PKR 50k</option>
        </select>

        {/* Experience */}
        <select value={experience} onChange={e => setExperience(e.target.value)} className={selectCls}>
          <option value="">Any Level</option>
          <option>Beginner</option>
          <option>Intermediate</option>
          <option>Expert</option>
        </select>

        {/* Sort */}
        <select value={sortBy} onChange={e => setSortBy(e.target.value)} className={cn(selectCls, 'ml-auto')}>
          <option value="match_desc">Highest Match</option>
          <option value="match_asc">Lowest Match</option>
          <option value="newest">Newest Projects</option>
          <option value="budget_high">Highest Budget</option>
        </select>

        {hasFilters && (
          <button onClick={clearFilters} className="text-xs font-semibold text-bad hover:underline">
            Clear
          </button>
        )}
      </div>

      {/* ── Result count ── */}
      <p className="text-sm text-muted">
        <strong className="text-navy">{filtered.length}</strong> recommendation{filtered.length !== 1 ? 's' : ''} found
      </p>

      {/* ── Recommendation cards or empty state ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white py-16 text-center">
          <Sparkles className="mb-3 h-10 w-10 text-muted/40" />
          <p className="text-lg font-bold text-navy">No recommendations available yet</p>
          <p className="mt-1.5 max-w-sm text-sm text-muted">
            Complete your freelancer profile and add your skills to receive more relevant project recommendations.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" to="/freelancer/profile/edit">Complete Profile</Button>
            <Button variant="outline" size="sm" to="/freelancer/skills">Add Skills</Button>
            <Button size="sm" to="/freelancer/projects">Browse Projects</Button>
          </div>
        </div>
      ) : (
        <>
          {/* Section heading */}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy">Best Matches For You</h2>
            <span className="text-xs text-muted">Sorted by: {sortBy === 'match_desc' ? 'Highest Match' : sortBy === 'match_asc' ? 'Lowest Match' : sortBy === 'newest' ? 'Newest' : 'Highest Budget'}</span>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {filtered.map(p => (
              <RecCard
                key={p.id}
                project={p}
                mySkills={mySkills}
                isSaved={isSaved(p)}
                onSave={toggleSave}
                onViewDetails={setViewRec}
                onApply={setApplyRec}
                hasApplied={hasApplied(p)}
              />
            ))}
          </div>
        </>
      )}

      {/* ── Skill gap analysis ── */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-navy">Improve Your Skill Match</h3>
            <Button size="sm" variant="outline" to="/freelancer/skills">
              <Wrench className="h-3.5 w-3.5" /> Manage Skills
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ok">Your Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {mySkills.map(s => (
                  <span key={s} className="rounded-full bg-emerald-50 border border-ok/20 px-2.5 py-0.5 text-xs font-medium text-ok">{s}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Suggested to Add</p>
              <div className="flex flex-wrap gap-1.5">
                {REC_SUGGESTED.map(s => (
                  <span key={s} className="rounded-full bg-amber-50 border border-warn/20 px-2.5 py-0.5 text-xs font-medium text-warn">{s}</span>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">Adding suggested skills can increase your match scores on 3+ recommended projects.</p>
        </Card>

        {/* Profile improvement */}
        <Card className="p-5">
          <h3 className="mb-4 font-bold text-navy">Improve Your Recommendations</h3>
          <div className="space-y-2.5">
            {[
              { label: 'Complete your professional profile', to: '/freelancer/profile/edit', icon: User },
              { label: 'Add more relevant technical skills', to: '/freelancer/skills',       icon: Wrench },
              { label: 'Upload portfolio projects',          to: '/freelancer/portfolio',    icon: Layers },
            ].map(item => (
              <Link key={item.label} to={item.to}
                className="flex items-center gap-3 rounded-lg border border-line p-3 transition-colors hover:border-brand hover:bg-brand-pale/40">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
                  <item.icon className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-semibold text-navy">{item.label}</span>
                <span className="ml-auto text-xs text-brand">→</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Detail modal ── */}
      <RecDetailModal
        open={!!viewRec}
        project={viewRec}
        onClose={() => setViewRec(null)}
        onApply={p => { setViewRec(null); setApplyRec(p) }}
        hasApplied={viewRec ? hasApplied(viewRec) : false}
        isSaved={viewRec ? isSaved(viewRec) : false}
        onSave={toggleSave}
      />

      {/* ── Proposal modal (reused from BrowseProjects) ── */}
      <ProposalModal
        open={!!applyRec}
        project={applyRec}
        onClose={() => setApplyRec(null)}
        appliedIds={applied}
        onApplied={handleApplied}
      />
    </div>
  )
}

