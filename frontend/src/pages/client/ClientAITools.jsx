/**
 * Client AI Tools — /client/ai-tools
 *
 * Three client-specific AI-assisted tools:
 *   1. Project Description Generator
 *   2. Budget Estimator (PKR)
 *   3. Skills Recommender
 *
 * All generation runs server-side via POST to /api/v1/client/ai/*.
 * No external AI provider is currently integrated — results are produced
 * by deterministic rule-based logic and are clearly labeled as such.
 */
import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle, Briefcase, Clipboard, FileText, PlusCircle,
  RefreshCw, Sparkles, Tag, Wrench, X,
} from 'lucide-react'
import { Button, Card, cn, useToast } from '../../components/ui'
import {
  generateProjectDescription,
  estimateProjectBudget,
  recommendProjectSkills,
} from '../../services/clientAiService'

// ── constants ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  'Web Development', 'Mobile Apps', 'UI/UX Design',
  'Data & AI', 'Writing', 'Multimedia',
]
const COMPLEXITIES = ['low', 'medium', 'high']
const COMPLEXITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' }

// ── Helpers ───────────────────────────────────────────────────────────────────

const fmtPKR = n => `PKR ${Number(n).toLocaleString('en-PK')}`

function inputCls(err) {
  return cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400',
    'focus:outline-none focus:ring-2 focus:ring-brand/20',
    err ? 'border-bad' : 'border-line focus:border-brand',
  )
}

function FieldErr({ msg }) {
  if (!msg) return null
  return <p className="mt-1 flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{msg}</p>
}

function AiLabel() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-brand/20 bg-brand-pale px-2 py-0.5 text-[11px] font-semibold text-brand">
      <Sparkles className="h-3 w-3" /> AI-assisted
    </span>
  )
}

function CopyBtn({ text }) {
  const toast = useToast()
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text)
          .then(() => toast('Copied to clipboard.'))
          .catch(() => toast('Copy failed.', 'error'))
      }}
      className="flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:bg-brand-pale hover:text-brand transition-colors"
    >
      <Clipboard className="h-3.5 w-3.5" /> Copy
    </button>
  )
}

// ── Tool shells ───────────────────────────────────────────────────────────────

function ToolCard({ icon: Icon, title, badge, children }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line bg-page px-5 py-3.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-pale text-brand">
          <Icon className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <h2 className="text-sm font-bold text-navy">{title}</h2>
        </div>
        {badge && <span className="text-xs text-muted">{badge}</span>}
      </div>
      <div className="p-5">{children}</div>
    </Card>
  )
}

// ── Tool 1: Project Description Generator ─────────────────────────────────────

function DescriptionGenerator() {
  const toast = useToast()
  const [form, setForm] = useState({
    title: '', category: '', skills: '', budget_min: '', budget_max: '', requirements: '',
  })
  const [err,     setErr]     = useState({})
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [edited,  setEdited]  = useState('')

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  // Skill tag state
  const [skillInput, setSkillInput] = useState('')
  const [skillTags,  setSkillTags]  = useState([])
  const addSkill = () => {
    const s = skillInput.trim()
    if (s && !skillTags.includes(s)) setSkillTags(prev => [...prev, s])
    setSkillInput('')
  }

  const submit = async e => {
    e.preventDefault()
    const x = {}
    if (!form.title.trim())    x.title    = 'Enter a project title.'
    if (!form.category.trim()) x.category = 'Select a category.'
    setErr(x)
    if (Object.keys(x).length) return

    setLoading(true)
    setResult(null)
    try {
      const payload = {
        title:        form.title.trim(),
        category:     form.category,
        skills:       skillTags,
        budget_min:   form.budget_min ? Number(form.budget_min) : undefined,
        budget_max:   form.budget_max ? Number(form.budget_max) : undefined,
        requirements: form.requirements.trim() || undefined,
      }
      const res = await generateProjectDescription(payload)
      setResult(res)
      setEdited(res.description)
    } catch (err) {
      toast(err?.message ?? 'Generation failed. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ToolCard icon={FileText} title="Project Description Generator">
      <form onSubmit={submit} noValidate className="space-y-4">
        {/* Title + Category */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">
              Project Title <span className="text-bad">*</span>
            </label>
            <input value={form.title} onChange={set('title')}
              placeholder="e.g. E-Commerce Website" className={inputCls(err.title)} />
            <FieldErr msg={err.title} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">
              Category <span className="text-bad">*</span>
            </label>
            <select value={form.category} onChange={set('category')}
              className={cn(inputCls(err.category), 'cursor-pointer')}>
              <option value="">Select…</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <FieldErr msg={err.category} />
          </div>
        </div>

        {/* Skills */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-navy">Required Skills</label>
          <div className="flex gap-2">
            <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
              placeholder="e.g. React, Python… (Enter to add)"
              className={cn(inputCls(false), 'flex-1')} />
            <Button type="button" size="sm" variant="outline" onClick={addSkill}>
              <PlusCircle className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
          {skillTags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skillTags.map(s => (
                <span key={s} className="inline-flex items-center gap-1 rounded-md bg-brand-pale px-2 py-0.5 text-xs font-medium text-brand">
                  {s}
                  <button type="button" onClick={() => setSkillTags(prev => prev.filter(x => x !== s))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Budget */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Min Budget (PKR)</label>
            <input type="number" min="0" value={form.budget_min} onChange={set('budget_min')}
              placeholder="e.g. 10000" className={inputCls(false)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Max Budget (PKR)</label>
            <input type="number" min="0" value={form.budget_max} onChange={set('budget_max')}
              placeholder="e.g. 25000" className={inputCls(false)} />
          </div>
        </div>

        {/* Requirements */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-navy">
            Special Requirements <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea rows={3} value={form.requirements} onChange={set('requirements')}
            placeholder="Any specific deliverables, deadlines, or technical preferences…"
            className={cn(inputCls(false), 'h-auto py-2.5 leading-relaxed')} />
        </div>

        <Button type="submit" loading={loading} className="w-full">
          <Sparkles className="h-4 w-4" />
          {loading ? 'Generating…' : 'Generate Description'}
        </Button>
      </form>

      {result && (
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AiLabel />
              <span className="text-xs text-muted">{result.word_count} words</span>
            </div>
            <div className="flex gap-1.5">
              <CopyBtn text={edited} />
              <button type="button" onClick={() => setResult(null)}
                className="flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:bg-red-50 hover:text-bad transition-colors">
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
          </div>
          <textarea
            rows={12}
            value={edited}
            onChange={e => setEdited(e.target.value)}
            className={cn(inputCls(false), 'h-auto py-2.5 font-mono text-xs leading-relaxed')}
          />
          <p className="text-[11px] text-muted">
            {result.note} You can edit the text above before copying or pasting into Post a Project.
          </p>
          <Button size="sm" variant="outline" to="/client/projects/post" className="mt-1">
            Use in Post a Project →
          </Button>
        </div>
      )}
    </ToolCard>
  )
}

// ── Tool 2: Budget Estimator ───────────────────────────────────────────────────

function BudgetEstimator() {
  const toast = useToast()
  const [form, setForm] = useState({
    title: '', category: '', complexity: 'medium', scope: '',
  })
  const [err,       setErr]       = useState({})
  const [result,    setResult]    = useState(null)
  const [loading,   setLoading]   = useState(false)
  const [skillTags, setSkillTags] = useState([])
  const [skillInput, setSkillInput] = useState('')

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  const addSkill = () => {
    const s = skillInput.trim()
    if (s && !skillTags.includes(s)) setSkillTags(prev => [...prev, s])
    setSkillInput('')
  }

  const submit = async e => {
    e.preventDefault()
    const x = {}
    if (!form.title.trim())    x.title    = 'Enter a project title.'
    if (!form.category.trim()) x.category = 'Select a category.'
    setErr(x)
    if (Object.keys(x).length) return

    setLoading(true)
    setResult(null)
    try {
      const res = await estimateProjectBudget({
        title:      form.title.trim(),
        category:   form.category,
        skills:     skillTags,
        complexity: form.complexity,
        scope:      form.scope.trim() || undefined,
      })
      setResult(res)
    } catch (err) {
      toast(err?.message ?? 'Estimation failed. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ToolCard icon={Briefcase} title="Budget Estimator (PKR)">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">
              Project Title <span className="text-bad">*</span>
            </label>
            <input value={form.title} onChange={set('title')}
              placeholder="e.g. Mobile App Redesign" className={inputCls(err.title)} />
            <FieldErr msg={err.title} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">
              Category <span className="text-bad">*</span>
            </label>
            <select value={form.category} onChange={set('category')}
              className={cn(inputCls(err.category), 'cursor-pointer')}>
              <option value="">Select…</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <FieldErr msg={err.category} />
          </div>
        </div>

        {/* Complexity */}
        <div>
          <label className="mb-2 block text-xs font-semibold text-navy">Project Complexity</label>
          <div className="grid grid-cols-3 gap-2">
            {COMPLEXITIES.map(c => (
              <button key={c} type="button" onClick={() => setForm(f => ({ ...f, complexity: c }))}
                className={cn(
                  'rounded-lg border py-2.5 text-xs font-semibold transition-all',
                  form.complexity === c
                    ? 'border-brand bg-brand text-white'
                    : 'border-line text-navy hover:border-brand/50 hover:bg-brand-pale',
                )}>
                {COMPLEXITY_LABELS[c]}
              </button>
            ))}
          </div>
        </div>

        {/* Skills */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-navy">Required Skills</label>
          <div className="flex gap-2">
            <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill() } }}
              placeholder="e.g. Python, Figma… (Enter to add)"
              className={cn(inputCls(false), 'flex-1')} />
            <Button type="button" size="sm" variant="outline" onClick={addSkill}>
              <PlusCircle className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
          {skillTags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {skillTags.map(s => (
                <span key={s} className="inline-flex items-center gap-1 rounded-md bg-brand-pale px-2 py-0.5 text-xs font-medium text-brand">
                  {s} <button type="button" onClick={() => setSkillTags(p => p.filter(x => x !== s))}><X className="h-3 w-3" /></button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Scope */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-navy">
            Project Scope <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea rows={2} value={form.scope} onChange={set('scope')}
            placeholder="Brief description of what you need delivered…"
            className={cn(inputCls(false), 'h-auto py-2.5')} />
        </div>

        <Button type="submit" loading={loading} className="w-full">
          <Sparkles className="h-4 w-4" /> {loading ? 'Estimating…' : 'Estimate Budget'}
        </Button>
      </form>

      {result && (
        <div className="mt-5 space-y-4">
          <AiLabel />

          {/* Range display */}
          <div className="rounded-xl border-2 border-brand bg-brand-pale/40 p-4 text-center">
            <p className="text-xs font-semibold text-muted uppercase tracking-wide">Estimated Range</p>
            <p className="mt-1 text-3xl font-extrabold text-navy">
              {fmtPKR(result.budget_min_pkr)} – {fmtPKR(result.budget_max_pkr)}
            </p>
          </div>

          {/* Rationale */}
          <p className="text-sm text-muted leading-relaxed">{result.rationale}</p>

          {/* Factors */}
          <div>
            <p className="mb-2 text-xs font-bold text-navy">Influencing Factors</p>
            <ul className="space-y-1">
              {result.factors.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-muted">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />{f}
                </li>
              ))}
            </ul>
          </div>

          {/* Disclaimer */}
          <div className="rounded-lg border border-dashed border-warn/40 bg-amber-50 px-3 py-2 text-xs text-amber-700">
            {result.disclaimer}
          </div>
        </div>
      )}
    </ToolCard>
  )
}

// ── Tool 3: Skills Recommender ─────────────────────────────────────────────────

const RELEVANCE_META = {
  core:        { label: 'Core',        bg: 'bg-brand text-white' },
  recommended: { label: 'Recommended', bg: 'bg-emerald-100 text-emerald-700' },
  optional:    { label: 'Optional',    bg: 'bg-slate-100 text-slate-600' },
}

function SkillsRecommender() {
  const toast = useToast()
  const [form, setForm] = useState({ title: '', description: '', category: '' })
  const [err,     setErr]     = useState({})
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState([])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    const x = {}
    if (!form.title.trim()) x.title = 'Enter a project title.'
    setErr(x)
    if (Object.keys(x).length) return

    setLoading(true)
    setResult(null)
    setSelected([])
    try {
      const res = await recommendProjectSkills({
        title:       form.title.trim(),
        description: form.description.trim() || undefined,
        category:    form.category || undefined,
      })
      setResult(res)
    } catch (err) {
      toast(err?.message ?? 'Recommendation failed. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const toggleSelect = name =>
    setSelected(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name])

  return (
    <ToolCard icon={Wrench} title="Skills Recommender">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-navy">
            Project Title <span className="text-bad">*</span>
          </label>
          <input value={form.title} onChange={set('title')}
            placeholder="e.g. Data Analysis Dashboard" className={inputCls(err.title)} />
          <FieldErr msg={err.title} />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-navy">
            Project Description <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea rows={3} value={form.description} onChange={set('description')}
            placeholder="Brief description — helps produce more accurate recommendations…"
            className={cn(inputCls(false), 'h-auto py-2.5')} />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-navy">
            Category <span className="font-normal text-muted">(optional)</span>
          </label>
          <select value={form.category} onChange={set('category')}
            className={cn(inputCls(false), 'cursor-pointer')}>
            <option value="">Auto-detect from title/description</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <Button type="submit" loading={loading} className="w-full">
          <Sparkles className="h-4 w-4" /> {loading ? 'Recommending…' : 'Recommend Skills'}
        </Button>
      </form>

      {result && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <AiLabel />
            {selected.length > 0 && (
              <CopyBtn text={selected.join(', ')} />
            )}
          </div>

          <p className="text-sm text-muted leading-relaxed">{result.summary}</p>

          {/* Legend */}
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.entries(RELEVANCE_META).map(([k, { label, bg }]) => (
              <span key={k} className={cn('rounded-full px-2.5 py-0.5 font-semibold', bg)}>{label}</span>
            ))}
          </div>

          {/* Skill chips — clickable to select */}
          <div className="flex flex-wrap gap-2">
            {result.skills.map(s => {
              const meta = RELEVANCE_META[s.relevance] ?? RELEVANCE_META.optional
              const isSelected = selected.includes(s.name)
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => toggleSelect(s.name)}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all',
                    isSelected
                      ? 'border-brand bg-brand text-white'
                      : `border-line bg-white text-navy hover:border-brand/50`,
                  )}
                  title={`${meta.label} skill — click to select`}
                >
                  <Tag className="mr-1 inline h-3 w-3" />{s.name}
                  <span className={cn(
                    'ml-2 rounded-full px-1.5 py-0.5 text-[10px]',
                    isSelected ? 'bg-white/20' : meta.bg,
                  )}>{meta.label}</span>
                </button>
              )
            })}
          </div>

          {selected.length > 0 && (
            <div className="rounded-lg border border-line bg-page p-3">
              <p className="mb-1 text-xs font-semibold text-navy">
                Selected ({selected.length}): <span className="font-normal text-muted">{selected.join(', ')}</span>
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                <CopyBtn text={selected.join(', ')} />
                <Button size="sm" variant="outline" to="/client/projects/post">
                  Use in Post a Project →
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolCard>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ClientAITools() {
  return (
    <div className="space-y-6 animate-rise">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">AI Tools</h1>
        <p className="mt-1 text-sm text-muted">
          AI-assisted tools to help you write better project descriptions, estimate budgets, and find the right skills.
        </p>
      </div>

      {/* Provider notice */}
      <div className="flex items-start gap-2 rounded-xl border border-dashed border-brand/30 bg-brand-pale/40 p-4 text-sm text-navy">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <div>
          <p className="font-semibold">AI-assisted generation</p>
          <p className="mt-0.5 text-xs text-muted">
            Results are generated by structured rule-based logic running on the backend server.
            No external AI provider (OpenAI, Gemini, etc.) is currently configured — integrating one
            will produce more natural outputs without changing the page or API contract.
          </p>
        </div>
      </div>

      {/* Tools grid */}
      <div className="space-y-6">
        <DescriptionGenerator />
        <BudgetEstimator />
        <SkillsRecommender />
      </div>
    </div>
  )
}
