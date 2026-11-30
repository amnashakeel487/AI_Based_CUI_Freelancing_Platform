/**
 * Post a Project — /client/projects/post
 *
 * 4-step wizard:
 *   Step 1 — Project Information (title, category, description)
 *   Step 2 — Skills & Requirements (skills, experience level, requirements)
 *   Step 3 — Budget & Timeline    (project type, min/max PKR, deadline)
 *   Step 4 — Review & Publish     (read-only summary, submit)
 *
 * On success → navigates to /client/projects (dashboard placeholder until
 * My Projects page is built).
 *
 * API: POST /api/v1/projects/  (new client endpoint, requires role=client auth)
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle, ArrowLeft, ArrowRight, Briefcase, Calendar, CheckCircle2,
  FileText, Info, PlusCircle, Tag, Upload, Wrench, X,
} from 'lucide-react'
import {
  Badge, Button, Card, DemoNotice, cn, useToast,
} from '../../components/ui'
import { getCategories, createProject, uploadProjectRequirementDoc } from '../../services/projectsService'
import { clearApiCache } from '../../services/api'

// ── constants ─────────────────────────────────────────────────────────────────

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Any level']

const PROJECT_TYPES = [
  { value: 'Fixed price', desc: 'Pay a set amount for the entire project.' },
  { value: 'Hourly',      desc: 'Pay an hourly rate based on time worked.' },
]

const STEPS = [
  { id: 'info',     label: 'Project Info',  icon: FileText },
  { id: 'skills',   label: 'Skills',        icon: Wrench },
  { id: 'budget',   label: 'Budget',        icon: Briefcase },
  { id: 'review',   label: 'Review',        icon: CheckCircle2 },
]

const EMPTY_FORM = {
  title: '',
  category: '',
  description: '',
  requirementDoc: null, // File | null
  skills: [],           // string[]
  skillInput: '',
  experience_level: 'Any level',
  requirements: [],     // string[]
  reqInput: '',
  project_type: 'Fixed price',
  budget_min: '',
  budget_max: '',
  deadline: '',
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const fmtPKR = (n) =>
  n ? `PKR ${Number(n).toLocaleString('en-PK')}` : '—'

function FieldErr({ msg }) {
  if (!msg) return null
  return (
    <p role="alert" className="mt-1 flex items-center gap-1 text-xs text-bad">
      <AlertCircle className="h-3.5 w-3.5" />{msg}
    </p>
  )
}

function inputCls(err) {
  return cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400',
    'focus:outline-none focus:ring-2 focus:ring-brand/20',
    err ? 'border-bad' : 'border-line focus:border-brand',
  )
}

// ── Step header ────────────────────────────────────────────────────────────────

function StepHeader({ current }) {
  return (
    <div className="mb-8">
      <ol className="flex items-center gap-0">
        {STEPS.map((s, i) => {
          const done   = i < current
          const active = i === current
          const Icon   = s.icon
          return (
            <li key={s.id} className="flex flex-1 items-center">
              <div className="flex shrink-0 flex-col items-center">
                <span className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold transition-all',
                  done   ? 'bg-ok text-white'
                  : active ? 'bg-brand text-white ring-4 ring-brand/20'
                  : 'bg-brand-pale text-muted',
                )}>
                  {done ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
                <span className={cn('mt-1.5 whitespace-nowrap text-[10px] font-semibold hidden sm:block',
                  active ? 'text-brand' : done ? 'text-ok' : 'text-muted',
                )}>{s.label}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={cn('mx-1 mb-5 h-0.5 flex-1 transition-colors', done ? 'bg-ok' : 'bg-brand-pale')} />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

// ── Step 1 ────────────────────────────────────────────────────────────────────

function Step1({ v, set, err, categories }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-navy">Project Information</h2>
        <p className="mt-1 text-sm text-muted">Describe your project so freelancers understand what you need.</p>
      </div>

      {/* Title */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">
          Project Title <span className="text-bad">*</span>
        </label>
        <input
          value={v.title}
          onChange={(e) => set('title')(e.target.value)}
          placeholder="e.g. Build a registration website for our campus event"
          className={inputCls(err.title)}
        />
        <FieldErr msg={err.title} />
        <p className="mt-1 text-xs text-muted">Be specific and concise — good titles attract the right freelancers.</p>
      </div>

      {/* Category */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">
          Category <span className="text-bad">*</span>
        </label>
        <select
          value={v.category}
          onChange={(e) => set('category')(e.target.value)}
          className={cn(inputCls(err.category), 'cursor-pointer')}
        >
          <option value="">Select a category…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>
        <FieldErr msg={err.category} />
      </div>

      {/* Description */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">
          Project Description <span className="text-bad">*</span>
        </label>
        <textarea
          rows={6}
          value={v.description}
          onChange={(e) => set('description')(e.target.value)}
          placeholder="Explain the project scope, goals, deliverables and any context a freelancer would need to understand your project."
          className={cn(inputCls(err.description), 'h-auto py-2.5 leading-relaxed')}
        />
        <FieldErr msg={err.description} />
        <p className="mt-1 text-xs text-muted">
          Minimum 50 characters. {v.description.length}/50
        </p>
      </div>

      {/* Requirements Document (optional) */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">
          Requirements Document
          <span className="ml-1 font-normal text-muted">(optional)</span>
        </label>
        {v.requirementDoc ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-brand/30 bg-brand-pale/40 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white">
                <FileText className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-navy">{v.requirementDoc.name}</p>
                <p className="text-xs text-muted">
                  {(v.requirementDoc.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => set('requirementDoc')(null)}
              aria-label="Remove document"
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-white hover:text-bad"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line bg-page/60 px-4 py-5 text-center transition-colors hover:border-brand/60 hover:bg-brand-pale/30">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-pale text-brand">
              <Upload className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold text-navy">
              Click to upload requirements document
            </span>
            <span className="text-[11px] text-muted">
              PDF, DOC, DOCX, TXT, or image · max 10 MB
            </span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.txt,image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (!file) return
                if (file.size > 10 * 1024 * 1024) {
                  return
                }
                set('requirementDoc')(file)
              }}
            />
          </label>
        )}
      </div>
    </div>
  )
}

// ── Step 2 ────────────────────────────────────────────────────────────────────

function Step2({ v, set, err }) {
  const addSkill = () => {
    const s = v.skillInput.trim()
    if (!s || v.skills.includes(s)) return
    set('skills')([...v.skills, s])
    set('skillInput')('')
  }
  const removeSkill = (s) => set('skills')(v.skills.filter((x) => x !== s))

  const addReq = () => {
    const r = v.reqInput.trim()
    if (!r) return
    set('requirements')([...v.requirements, r])
    set('reqInput')('')
  }
  const removeReq = (r) => set('requirements')(v.requirements.filter((x) => x !== r))

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-navy">Skills & Requirements</h2>
        <p className="mt-1 text-sm text-muted">Help freelancers understand what expertise you are looking for.</p>
      </div>

      {/* Skills */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">
          Required Skills <span className="text-bad">*</span>
        </label>
        <div className="flex gap-2">
          <input
            value={v.skillInput}
            onChange={(e) => set('skillInput')(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
            placeholder="e.g. React, Python, Figma"
            className={cn(inputCls(err.skills), 'flex-1')}
          />
          <Button type="button" variant="outline" size="sm" onClick={addSkill}>
            <PlusCircle className="h-4 w-4" /> Add
          </Button>
        </div>
        <FieldErr msg={err.skills} />
        {v.skills.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {v.skills.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 rounded-md bg-brand-pale px-2.5 py-1 text-xs font-semibold text-brand">
                <Tag className="h-3 w-3" />{s}
                <button type="button" onClick={() => removeSkill(s)} aria-label={`Remove ${s}`}
                  className="ml-0.5 rounded hover:text-bad">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <p className="mt-1 text-xs text-muted">Press Enter or click Add. Add at least one skill.</p>
      </div>

      {/* Experience level */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">Experience Level</label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EXPERIENCE_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => set('experience_level')(lvl)}
              className={cn(
                'rounded-lg border px-3 py-2 text-sm font-semibold transition-all',
                v.experience_level === lvl
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-navy hover:border-brand/50 hover:bg-brand-pale',
              )}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Additional requirements */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">
          Additional Requirements
          <span className="ml-1 font-normal text-muted">(optional)</span>
        </label>
        <div className="flex gap-2">
          <input
            value={v.reqInput}
            onChange={(e) => set('reqInput')(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addReq() } }}
            placeholder="e.g. Must be available for video calls, Provide weekly updates"
            className={cn(inputCls(false), 'flex-1')}
          />
          <Button type="button" variant="outline" size="sm" onClick={addReq}>
            <PlusCircle className="h-4 w-4" /> Add
          </Button>
        </div>
        {v.requirements.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {v.requirements.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-page px-3 py-2 text-sm">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-ok" />{r}</span>
                <button type="button" onClick={() => removeReq(r)} aria-label="Remove"
                  className="text-muted hover:text-bad"><X className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

// ── Step 3 ────────────────────────────────────────────────────────────────────

function Step3({ v, set, err }) {
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-navy">Budget & Timeline</h2>
        <p className="mt-1 text-sm text-muted">Help freelancers understand your budget and expected timeline.</p>
      </div>

      {/* Project type */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-navy">Project Type <span className="text-bad">*</span></label>
        <div className="grid gap-3 sm:grid-cols-2">
          {PROJECT_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => set('project_type')(t.value)}
              className={cn(
                'flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-all',
                v.project_type === t.value
                  ? 'border-brand bg-brand-pale ring-2 ring-brand/20'
                  : 'border-line bg-white hover:border-brand/50',
              )}
            >
              <span className={cn('text-sm font-bold', v.project_type === t.value ? 'text-brand' : 'text-navy')}>
                {t.value}
              </span>
              <span className="text-xs text-muted">{t.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Budget range */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy">
            Minimum Budget (PKR) <span className="text-bad">*</span>
          </label>
          <input
            type="number"
            min="0"
            step="1000"
            value={v.budget_min}
            onChange={(e) => set('budget_min')(e.target.value)}
            placeholder="e.g. 10000"
            className={inputCls(err.budget_min)}
          />
          <FieldErr msg={err.budget_min} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy">
            Maximum Budget (PKR) <span className="text-bad">*</span>
          </label>
          <input
            type="number"
            min="0"
            step="1000"
            value={v.budget_max}
            onChange={(e) => set('budget_max')(e.target.value)}
            placeholder="e.g. 25000"
            className={inputCls(err.budget_max)}
          />
          <FieldErr msg={err.budget_max} />
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-dashed border-brand/30 bg-brand-pale/40 p-3 text-xs text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        Budget is in Pakistani Rupees (PKR). The maximum budget is used as the headline figure freelancers see when browsing.
      </div>

      {/* Deadline */}
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-navy">
          Project Deadline
          <span className="ml-1 font-normal text-muted">(optional)</span>
        </label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="date"
            min={today}
            value={v.deadline}
            onChange={(e) => set('deadline')(e.target.value)}
            className={cn(inputCls(err.deadline), 'pl-9')}
          />
        </div>
        <FieldErr msg={err.deadline} />
        <p className="mt-1 text-xs text-muted">Leave empty if no fixed deadline.</p>
      </div>
    </div>
  )
}

// ── Step 4: Review ────────────────────────────────────────────────────────────

function ReviewRow({ label, value }) {
  return (
    <div className="flex gap-3 border-b border-line py-3 last:border-0">
      <span className="w-36 shrink-0 text-sm font-semibold text-muted">{label}</span>
      <span className="text-sm text-navy">{value || <span className="text-muted italic">Not provided</span>}</span>
    </div>
  )
}

function Step4({ v, onEdit }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-navy">Review & Publish</h2>
        <p className="mt-1 text-sm text-muted">Review your project details before posting.</p>
      </div>

      <Card className="divide-y divide-line overflow-hidden">
        {/* Info */}
        <div className="flex items-center justify-between bg-page px-4 py-2.5">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Project Information</span>
          <button type="button" onClick={() => onEdit(0)}
            className="text-xs font-semibold text-brand hover:underline">Edit</button>
        </div>
        <div className="px-4">
          <ReviewRow label="Title" value={v.title} />
          <ReviewRow label="Category" value={v.category} />
          <ReviewRow label="Description" value={v.description} />
          <ReviewRow
            label="Requirements Doc"
            value={v.requirementDoc ? v.requirementDoc.name : 'None attached'}
          />
        </div>

        {/* Skills */}
        <div className="flex items-center justify-between bg-page px-4 py-2.5">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Skills & Requirements</span>
          <button type="button" onClick={() => onEdit(1)}
            className="text-xs font-semibold text-brand hover:underline">Edit</button>
        </div>
        <div className="px-4 py-3">
          <div className="mb-2 flex flex-wrap gap-1">
            {v.skills.length
              ? v.skills.map((s) => <Badge key={s} tone="blue">{s}</Badge>)
              : <span className="text-sm italic text-muted">None added</span>}
          </div>
          <p className="text-sm text-navy">Experience: {v.experience_level}</p>
          {v.requirements.length > 0 && (
            <ul className="mt-2 space-y-1">
              {v.requirements.map((r, i) => (
                <li key={i} className="flex items-start gap-1.5 text-sm text-navy">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />{r}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Budget */}
        <div className="flex items-center justify-between bg-page px-4 py-2.5">
          <span className="text-xs font-bold uppercase tracking-wide text-muted">Budget & Timeline</span>
          <button type="button" onClick={() => onEdit(2)}
            className="text-xs font-semibold text-brand hover:underline">Edit</button>
        </div>
        <div className="px-4">
          <ReviewRow label="Project Type" value={v.project_type} />
          <ReviewRow label="Budget Range"
            value={`${fmtPKR(v.budget_min)} – ${fmtPKR(v.budget_max)}`} />
          <ReviewRow label="Deadline" value={v.deadline || 'No fixed deadline'} />
        </div>
      </Card>

      <div className="flex items-start gap-2 rounded-lg border border-dashed border-brand/30 bg-brand-pale/40 p-3 text-xs text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        Once published, your project will be visible to all approved freelancers on the platform.
      </div>
    </div>
  )
}

// ── Validation ────────────────────────────────────────────────────────────────

function validateStep(step, v) {
  const e = {}
  if (step === 0) {
    if (!v.title.trim())          e.title    = 'Enter a project title.'
    if (!v.category)              e.category = 'Select a category.'
    if (v.description.trim().length < 50)
                                  e.description = 'Description must be at least 50 characters.'
  }
  if (step === 1) {
    if (v.skills.length === 0)    e.skills   = 'Add at least one required skill.'
  }
  if (step === 2) {
    const mn = Number(v.budget_min)
    const mx = Number(v.budget_max)
    if (!v.budget_min || isNaN(mn) || mn <= 0) e.budget_min = 'Enter a valid minimum budget.'
    if (!v.budget_max || isNaN(mx) || mx <= 0) e.budget_max = 'Enter a valid maximum budget.'
    if (!e.budget_min && !e.budget_max && mx < mn)
      e.budget_max = 'Maximum budget must be ≥ minimum budget.'
  }
  return e
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function PostProject() {
  const nav   = useNavigate()
  const toast = useToast()

  const [step, setStep]   = useState(0)
  const [v,    setV]      = useState(EMPTY_FORM)
  const [err,  setErr]    = useState({})
  const [busy, setBusy]   = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const [rawCategories, setRawCategories] = useState([])

  // Fetch categories once on mount
  useEffect(() => {
    getCategories().then((cats) => setRawCategories(cats || [])).catch(() => {})
  }, [])

  const set = useCallback((key) => (val) =>
    setV((prev) => ({ ...prev, [key]: val })), [])

  const next = () => {
    const errors = validateStep(step, v)
    setErr(errors)
    if (Object.keys(errors).length) return
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
    setErr({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const back = () => {
    setStep((s) => Math.max(s - 1, 0))
    setErr({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const goToStep = (s) => { setStep(s); setErr({}) }

  const submit = async () => {
    if (submitted || busy) return
    setBusy(true)
    try {
      // Build requirements array: include experience level if not "Any level"
      const reqList = [...v.requirements]
      if (v.experience_level && v.experience_level !== 'Any level') {
        reqList.unshift(`Experience level: ${v.experience_level}`)
      }

      // Upload optional requirements document if attached
      if (v.requirementDoc) {
        const uploaded = await uploadProjectRequirementDoc(v.requirementDoc)
        const docRef = uploaded.download_url ? `${uploaded.name} (${uploaded.download_url})` : uploaded.name
        reqList.push(`Requirements document: ${docRef}`)
      }

      const payload = {
        title:            v.title.trim(),
        description:      v.description.trim(),
        category:         v.category || null,
        skills:           v.skills,
        requirements:     reqList,
        experience_level: v.experience_level,
        project_type:     v.project_type,
        budget_min:       Number(v.budget_min),
        budget_max:       Number(v.budget_max),
        deadline:         v.deadline || null,
      }

      const result = await createProject(payload)
      clearApiCache()   // ensure My Projects sees the new entry immediately
      setSubmitted(true)
      toast('Project published successfully!')
      nav('/client/projects')
    } catch (err) {
      toast(err.message || 'Failed to publish project. Please try again.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-3">
        <Link to="/client/dashboard"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line hover:bg-brand-pale hover:text-brand transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Post a Project</h1>
          <p className="text-sm text-muted">Step {step + 1} of {STEPS.length} — {STEPS[step].label}</p>
        </div>
      </div>

      {/* Step indicator */}
      <StepHeader current={step} />

      {/* Step content */}
      <Card className="p-6">
        {step === 0 && <Step1 v={v} set={set} err={err} categories={rawCategories} />}
        {step === 1 && <Step2 v={v} set={set} err={err} />}
        {step === 2 && <Step3 v={v} set={set} err={err} />}
        {step === 3 && <Step4 v={v} onEdit={goToStep} />}

        {/* Navigation */}
        <div className={cn('mt-8 flex gap-3', step > 0 ? 'justify-between' : 'justify-end')}>
          {step > 0 && (
            <Button type="button" variant="outline" onClick={back} disabled={busy}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={next}>
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" onClick={submit} loading={busy} disabled={submitted}>
              {busy ? 'Publishing…' : 'Publish Project'}
            </Button>
          )}
        </div>
      </Card>

      {/* Cancel */}
      <p className="text-center text-sm text-muted">
        Not ready?{' '}
        <Link to="/client/dashboard" className="font-semibold text-brand hover:underline">
          Cancel and return to dashboard
        </Link>
      </p>
    </div>
  )
}
