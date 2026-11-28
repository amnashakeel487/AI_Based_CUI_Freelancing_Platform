import { useState, useMemo, useEffect } from 'react'
import {
  AlertCircle, BookOpen, Brain, Code2, Database, Edit3,
  Layers, Layout, Plus, Search, Sparkles, Trash2, Wrench, X,
} from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState,
  ErrorState, LoadingState, Modal, Progress,
  StatCard, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { getMySkills, replaceSkills } from '../../services/skillsService'

// ─── constants ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: 'all',      label: 'All Skills',         icon: Layers  },
  { id: 'frontend', label: 'Frontend',            icon: Layout  },
  { id: 'backend',  label: 'Backend',             icon: Code2   },
  { id: 'database', label: 'Database',            icon: Database },
  { id: 'ai',       label: 'AI / ML',             icon: Brain   },
  { id: 'other',    label: 'Other',               icon: Wrench  },
]

const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Expert']

const LEVEL_META = {
  Beginner:     { color: 'text-muted',  bg: 'bg-slate-100',   bar: 'bg-slate-400',  pct: 25 },
  Intermediate: { color: 'text-warn',   bg: 'bg-amber-50',    bar: 'bg-warn',       pct: 50 },
  Advanced:     { color: 'text-brand',  bg: 'bg-brand-pale',  bar: 'bg-brand',      pct: 75 },
  Expert:       { color: 'text-ok',     bg: 'bg-emerald-50',  bar: 'bg-ok',         pct: 100 },
}

// Demo seed — used as the initial state if the backend returns nothing
const DEMO_SKILLS = [
  { name: 'React.js',         level: 'Advanced',     category: 'frontend', years: '2',   description: 'Component architecture, hooks, context, performance optimisation' },
  { name: 'Python',           level: 'Advanced',     category: 'backend',  years: '2',   description: 'FastAPI, scripting, data processing' },
  { name: 'JavaScript',       level: 'Intermediate', category: 'frontend', years: '1',   description: 'ES6+, async/await, DOM manipulation' },
  { name: 'HTML & CSS',       level: 'Advanced',     category: 'frontend', years: '3',   description: 'Semantic HTML, Tailwind CSS, responsive design' },
  { name: 'Machine Learning', level: 'Beginner',     category: 'ai',       years: '0.5', description: 'Supervised learning, scikit-learn basics' },
  { name: 'SQL',              level: 'Intermediate', category: 'database', years: '1',   description: 'PostgreSQL, query optimisation, joins' },
]

function normaliseSkills(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return DEMO_SKILLS
  return raw.map((s, i) => ({
    name:        s.name        || s.skill_name || `Skill ${i + 1}`,
    level:       s.level       || 'Intermediate',
    category:    s.category    || 'other',
    years:       s.years       || '',
    description: s.description || '',
  }))
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function countByLevel(skills, lvl) {
  return skills.filter(s => s.level === lvl).length
}

function completionPct(skills) {
  if (skills.length === 0) return 0
  const target = 8
  return Math.min(100, Math.round((skills.length / target) * 100))
}

// ─── Skill card ───────────────────────────────────────────────────────────────

function SkillCard({ skill, onEdit, onDelete }) {
  const meta = LEVEL_META[skill.level] || LEVEL_META.Beginner
  return (
    <div className="group flex flex-col gap-3 rounded-xl border border-line bg-white p-5 shadow-card transition-shadow hover:shadow-md">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-bold text-navy">{skill.name}</p>
          <p className="mt-0.5 text-xs capitalize text-muted">{skill.category.replace('ai', 'AI / ML')}</p>
        </div>
        <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button
            onClick={() => onEdit(skill)}
            className="rounded-lg p-1.5 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
            aria-label={`Edit ${skill.name}`}
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onDelete(skill)}
            className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-bad transition-colors"
            aria-label={`Delete ${skill.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Level + years */}
      <div className="flex items-center justify-between gap-2">
        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', meta.bg, meta.color)}>
          {skill.level}
        </span>
        {skill.years && (
          <span className="text-xs text-muted">
            {skill.years === '0.5' ? '6 months' : `${skill.years} yr${skill.years > 1 ? 's' : ''}`}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn('h-full rounded-full transition-all', meta.bar)}
          style={{ width: `${meta.pct}%` }}
        />
      </div>

      {/* Description */}
      {skill.description && (
        <p className="line-clamp-2 text-xs text-muted">{skill.description}</p>
      )}
    </div>
  )
}

// ─── Skill form modal ─────────────────────────────────────────────────────────

function SkillModal({ open, onClose, onSave, initial, existingNames }) {
  const empty = { name: '', category: 'frontend', level: 'Intermediate', years: '', description: '' }
  const [form, setForm] = useState(empty)
  const [err, setErr]   = useState({})

  // Seed form when opening
  useEffect(() => {
    if (open) {
      setForm(initial ? { ...initial } : empty)
      setErr({})
    }
  }, [open])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const x = {}
    if (!form.name.trim())     x.name     = 'Skill name is required.'
    if (!form.category)        x.category  = 'Please select a category.'
    if (!form.level)           x.level     = 'Please select a proficiency level.'
    if (!initial && existingNames.some(n => n.toLowerCase() === form.name.trim().toLowerCase()))
      x.name = `"${form.name.trim()}" is already in your skills list.`
    return x
  }

  const submit = e => {
    e.preventDefault()
    const x = validate()
    setErr(x)
    if (Object.keys(x).length) return
    onSave({ ...form, name: form.name.trim() })
  }

  const inputCls = hasErr => cn(
    'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20',
    hasErr ? 'border-bad focus:border-bad' : 'border-line focus:border-brand'
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Edit Skill' : 'Add Skill'}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="skill-form">
            {initial ? 'Save Changes' : 'Save Skill'}
          </Button>
        </>
      }
    >
      <form id="skill-form" onSubmit={submit} noValidate className="space-y-4">

        {/* Skill name */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">
            Skill name <span className="text-bad">*</span>
          </label>
          <input
            value={form.name}
            onChange={set('name')}
            placeholder="e.g. React.js"
            className={inputCls(!!err.name)}
          />
          {err.name && (
            <p className="flex items-center gap-1 text-xs text-bad">
              <AlertCircle className="h-3.5 w-3.5" />{err.name}
            </p>
          )}
        </div>

        {/* Category */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">
            Category <span className="text-bad">*</span>
          </label>
          <select value={form.category} onChange={set('category')} className={inputCls(!!err.category)}>
            <option value="">Select category…</option>
            <option value="frontend">Frontend</option>
            <option value="backend">Backend</option>
            <option value="database">Database</option>
            <option value="ai">AI / Machine Learning</option>
            <option value="mobile">Mobile Development</option>
            <option value="design">Design</option>
            <option value="other">Other</option>
          </select>
          {err.category && (
            <p className="flex items-center gap-1 text-xs text-bad">
              <AlertCircle className="h-3.5 w-3.5" />{err.category}
            </p>
          )}
        </div>

        {/* Level */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">
            Proficiency level <span className="text-bad">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LEVELS.map(lvl => {
              const m = LEVEL_META[lvl]
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, level: lvl }))}
                  className={cn(
                    'rounded-lg border py-2 text-xs font-semibold transition-colors',
                    form.level === lvl
                      ? 'border-brand bg-brand-pale text-brand'
                      : 'border-line bg-white text-muted hover:border-brand/40 hover:bg-brand-pale/50'
                  )}
                >
                  {lvl}
                </button>
              )
            })}
          </div>
          {err.level && (
            <p className="flex items-center gap-1 text-xs text-bad">
              <AlertCircle className="h-3.5 w-3.5" />{err.level}
            </p>
          )}
        </div>

        {/* Years */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">Years of experience</label>
          <select value={form.years} onChange={set('years')} className={inputCls(false)}>
            <option value="">Select…</option>
            <option value="0.5">Less than 1 year</option>
            <option value="1">1 year</option>
            <option value="2">2 years</option>
            <option value="3">3 years</option>
            <option value="4">4 years</option>
            <option value="5">5+ years</option>
          </select>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">Short description (optional)</label>
          <textarea
            value={form.description}
            onChange={set('description')}
            rows={3}
            placeholder="Briefly describe what you can do with this skill…"
            className={cn(inputCls(false), 'h-auto py-2')}
          />
        </div>
      </form>
    </Modal>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Skills() {
  const toast = useToast()
  const { data: saved, loading, error, reload } = useAsync(getMySkills)

  const [skills, setSkillsState] = useState(null)
  const [saving,   setSaving]    = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [search,    setSearch]   = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing,   setEditing]  = useState(null)   // skill being edited
  const [toDelete,  setToDelete] = useState(null)   // skill pending delete confirm

  // Displayed list = local edits OR server data OR demo data
  const displayed = skills ?? normaliseSkills(saved)

  // Update local state helper
  const setSkills = s => setSkillsState(Array.isArray(s) ? s : [])

  // ── derived stats ──
  const total        = displayed.length
  const advancedCnt  = countByLevel(displayed, 'Advanced') + countByLevel(displayed, 'Expert')
  const intermedCnt  = countByLevel(displayed, 'Intermediate')
  const beginnerCnt  = countByLevel(displayed, 'Beginner')
  const pct          = completionPct(displayed)

  // ── filtered list ──
  const filtered = useMemo(() => {
    let list = displayed
    if (activeTab !== 'all') list = list.filter(s => s.category === activeTab)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
      )
    }
    return list
  }, [displayed, activeTab, search])

  // ── save to backend ──
  const saveToBackend = async (list) => {
    setSaving(true)
    try {
      await replaceSkills(list.map(s => ({ name: s.name, level: s.level })))
      toast('Skills saved.')
    } catch (err) {
      toast(err.message || 'Could not save skills to server.', 'error')
    } finally {
      setSaving(false)
    }
  }

  // ── add / edit ──
  const handleSave = (formData) => {
    let updated
    if (editing) {
      updated = displayed.map(s => s.name === editing.name ? { ...s, ...formData } : s)
    } else {
      updated = [...displayed, formData]
    }
    setSkills(updated)
    saveToBackend(updated)
    setModalOpen(false)
    setEditing(null)
  }

  // ── delete ──
  const handleDelete = () => {
    const updated = displayed.filter(s => s.name !== toDelete.name)
    setSkills(updated)
    saveToBackend(updated)
    setToDelete(null)
    toast(`"${toDelete.name}" removed.`)
  }

  const openAdd  = () => { setEditing(null); setModalOpen(true) }
  const openEdit = s  => { setEditing(s);    setModalOpen(true) }

  // ── loading / error ──
  if (loading) return (
    <div className="animate-rise space-y-6">
      {/* Header skeleton */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-32 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-64 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-200" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0,1,2,3].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0,1,2,3,4,5].map(i => <div key={i} className="h-36 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  )

  if (error) return (
    <ErrorState
      title="Could not load skills"
      text={error.message || 'Check that the backend is running.'}
      onRetry={reload}
    />
  )

  return (
    <div className="animate-rise space-y-6">

      {/* ── Page header ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">My Skills</h1>
          <p className="mt-1 text-sm text-muted">
            Manage your expertise and improve your project recommendations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Completion pill */}
          <div className="hidden items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 sm:flex">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-muted">{pct}% complete</span>
          </div>
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Skill
          </Button>
        </div>
      </div>

      {/* ── Stats row ────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Layers}  label="Total skills"       value={total}        note="Across all categories" />
        <StatCard icon={BookOpen} label="Advanced / Expert" value={advancedCnt}  note="High proficiency" />
        <StatCard icon={Code2}   label="Intermediate"        value={intermedCnt}  note="Comfortable level" />
        <StatCard icon={Wrench}  label="Beginner"            value={beginnerCnt}  note="Still learning" />
      </div>

      {/* ── AI recommendation info card ───────────────────────────────── */}
      <div className="flex flex-col gap-4 overflow-hidden rounded-xl border border-brand/20 bg-gradient-to-r from-brand-pale to-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <p className="font-bold text-navy">Improve Your AI Project Matches</p>
            <p className="mt-0.5 text-sm text-muted">
              Your skills help our recommendation system identify projects that match your expertise.
              {total < 5 && ' Add more relevant skills to improve your project matches.'}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 w-32 overflow-hidden rounded-full bg-brand/20">
                <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
              <span className="text-xs font-semibold text-brand">{pct}% profile completeness</span>
            </div>
          </div>
        </div>
        <Button variant="outline" to="/freelancer/recommendations" className="shrink-0 border-brand/30 text-brand hover:bg-brand hover:text-white">
          View AI Recommendations
        </Button>
      </div>

      {/* ── Category tabs + search ────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Category tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-line pb-0.5 sm:border-0 sm:pb-0">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                activeTab === cat.id
                  ? 'bg-brand text-white'
                  : 'text-muted hover:bg-brand-pale hover:text-navy'
              )}
            >
              <cat.icon className="h-3.5 w-3.5" />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative shrink-0 sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search skills…"
            className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* ── Skills grid ───────────────────────────────────────────────── */}
      {total === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={Wrench}
            title="No skills added yet"
            text="Adding skills helps the platform match you with relevant projects and clients in your area of expertise."
            action={
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4" /> Add Your First Skill
              </Button>
            }
          />
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={Search}
            title="No matching skills"
            text="Try a different category or search term."
            action={
              <Button variant="outline" onClick={() => { setActiveTab('all'); setSearch('') }}>
                Clear filters
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(s => (
            <SkillCard
              key={s.name}
              skill={s}
              onEdit={openEdit}
              onDelete={setToDelete}
            />
          ))}
        </div>
      )}

      {/* ── Add / edit modal ──────────────────────────────────────────── */}
      <SkillModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null) }}
        onSave={handleSave}
        initial={editing}
        existingNames={displayed.map(s => s.name)}
      />

      {/* ── Delete confirm ────────────────────────────────────────────── */}
      <ConfirmDialog
        open={!!toDelete}
        danger
        title="Remove skill?"
        text={`"${toDelete?.name}" will be removed from your skill list. This cannot be undone.`}
        confirmLabel="Remove"
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
