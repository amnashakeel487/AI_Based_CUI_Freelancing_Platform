import { useState, useEffect, useMemo } from 'react'
import {
  AlertCircle, BookOpen, Calendar, Code2, ExternalLink,
  FolderKanban, Github, Globe, Layers, Lightbulb, Pencil,
  Plus, Search, Star, Trash2, Upload, X,
} from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState,
  LoadingState, Modal, StatCard, cn, useToast,
} from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import {
  createPortfolioItem,
  deletePortfolioItem,
  getPortfolio,
  updatePortfolioItem,
  uploadPortfolioImage,
} from '../../services/portfolioService'

// ─── constants ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  'All',
  'Web Development',
  'Backend Development',
  'Full Stack Development',
  'AI / Machine Learning',
  'Mobile Development',
  'Other',
]

// Gradient thumbnails when no image is provided — keyed by category
const THUMB_GRADIENTS = {
  'Web Development':       'from-blue-500 to-indigo-600',
  'Backend Development':   'from-slate-500 to-slate-700',
  'Full Stack Development':'from-violet-500 to-purple-700',
  'AI / Machine Learning': 'from-emerald-500 to-teal-600',
  'Mobile Development':    'from-orange-400 to-pink-600',
  'Other':                 'from-muted to-navy',
  'default':               'from-brand to-navy',
}

// Demo seed used when backend returns nothing
const DEMO_PROJECTS = [
  {
    id: 'demo-1',
    title: 'E-Commerce Website',
    description: 'A responsive online shopping platform with product listings, cart, and checkout interface. Implements modern UX patterns and mobile-first design.',
    technologies: ['React', 'JavaScript', 'Tailwind CSS'],
    category: 'Web Development',
    link: 'https://example.com',
    github_url: '',
    completion_date: '2026-08',
    featured: true,
    image_url: '',
  },
  {
    id: 'demo-2',
    title: 'AI House Price Predictor',
    description: 'A machine learning application that predicts house prices using property features such as location, size, and age. Trained on real-world data.',
    technologies: ['Python', 'Scikit-learn', 'Pandas'],
    category: 'AI / Machine Learning',
    link: '',
    github_url: 'https://github.com/example/house-price',
    completion_date: '2026-06',
    featured: false,
    image_url: '',
  },
  {
    id: 'demo-3',
    title: 'Flask Blog Platform',
    description: 'A blog platform with user authentication, post management, comment threads, and an admin panel. Built with Flask and SQLite.',
    technologies: ['Python', 'Flask', 'SQLite', 'Bootstrap'],
    category: 'Backend Development',
    link: '',
    github_url: 'https://github.com/example/flask-blog',
    completion_date: '2026-04',
    featured: false,
    image_url: '',
  },
  {
    id: 'demo-4',
    title: 'Price Monitoring Application',
    description: 'A web application that tracks product prices across multiple stores and displays price history with interactive charts.',
    technologies: ['FastAPI', 'React', 'Python'],
    category: 'Full Stack Development',
    link: 'https://example.com/price-monitor',
    github_url: '',
    completion_date: '2026-09',
    featured: true,
    image_url: '',
  },
]

const BLANK_FORM = {
  id: '', title: '', description: '', detailed_description: '',
  category: '', tech_input: '', link: '', github_url: '',
  completion_date: '', featured: false, image_url: '',
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function normalise(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return DEMO_PROJECTS
  return raw.map(p => ({
    ...p,
    technologies: Array.isArray(p.technologies) ? p.technologies : [],
    category:     p.category      || 'Other',
    featured:     p.featured      ?? false,
    github_url:   p.github_url    || '',
    completion_date: p.completion_date || '',
  }))
}

function toForm(p) {
  return {
    id: p.id || '',
    title: p.title || '',
    description: p.description || '',
    detailed_description: p.detailed_description || '',
    category: p.category || '',
    tech_input: (p.technologies || []).join(', '),
    link: p.link || '',
    github_url: p.github_url || '',
    completion_date: p.completion_date || '',
    featured: p.featured ?? false,
    image_url: p.image_url || '',
  }
}

function techFromInput(str) {
  return str.split(',').map(t => t.trim()).filter(Boolean)
}

function formatDate(str) {
  if (!str) return ''
  const [y, m] = str.split('-')
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return m ? `${months[parseInt(m, 10) - 1]} ${y}` : y
}

// ─── Thumbnail ────────────────────────────────────────────────────────────────

function Thumbnail({ project, className = '' }) {
  if (project.image_url) {
    return (
      <img
        src={project.image_url}
        alt={project.title}
        className={cn('h-full w-full object-cover', className)}
      />
    )
  }
  const grad = THUMB_GRADIENTS[project.category] || THUMB_GRADIENTS.default
  const initials = project.title.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
  return (
    <div className={cn(`flex items-center justify-center bg-gradient-to-br ${grad}`, className)}>
      <span className="text-3xl font-extrabold tracking-tight text-white/80">{initials}</span>
    </div>
  )
}

// ─── Project card ─────────────────────────────────────────────────────────────

function ProjectCard({ project, onView, onEdit, onDelete, onToggleFeatured }) {
  const techList = project.technologies.slice(0, 3)
  const extra    = project.technologies.length - 3

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-card transition-shadow hover:shadow-md">
      {/* Thumbnail */}
      <div className="relative h-40 overflow-hidden">
        <Thumbnail project={project} className="h-40 transition-transform duration-300 group-hover:scale-105" />
        {/* Featured badge */}
        {project.featured && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-warn px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
            <Star className="h-3 w-3 fill-white" /> Featured
          </span>
        )}
        {/* Category chip */}
        <span className="absolute bottom-3 right-3 rounded-full border border-white/20 bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
          {project.category}
        </span>
        {/* Hover action overlay */}
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-navy/60 opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
          <button
            onClick={() => onView(project)}
            className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-navy hover:bg-brand-pale"
          >
            View Details
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="font-bold text-navy leading-snug">{project.title}</h3>
          {project.completion_date && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Calendar className="h-3 w-3" />{formatDate(project.completion_date)}
            </p>
          )}
        </div>

        <p className="line-clamp-2 flex-1 text-sm text-muted">{project.description}</p>

        {/* Tech tags */}
        <div className="flex flex-wrap gap-1.5">
          {techList.map(t => (
            <span key={t} className="rounded-full bg-brand-pale px-2.5 py-0.5 text-xs font-medium text-brand">
              {t}
            </span>
          ))}
          {extra > 0 && (
            <span className="rounded-full bg-page px-2.5 py-0.5 text-xs text-muted">+{extra}</span>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-line pt-3">
          <div className="flex gap-1.5">
            {project.link && (
              <a href={project.link} target="_blank" rel="noreferrer"
                className="rounded-lg p-1.5 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
                aria-label="Live site">
                <Globe className="h-4 w-4" />
              </a>
            )}
            {project.github_url && (
              <a href={project.github_url} target="_blank" rel="noreferrer"
                className="rounded-lg p-1.5 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
                aria-label="GitHub">
                <Github className="h-4 w-4" />
              </a>
            )}
            <button
              onClick={() => onToggleFeatured(project)}
              className={cn(
                'rounded-lg p-1.5 transition-colors',
                project.featured
                  ? 'text-warn hover:bg-amber-50'
                  : 'text-muted hover:bg-brand-pale hover:text-brand'
              )}
              aria-label={project.featured ? 'Unmark featured' : 'Mark as featured'}
              title={project.featured ? 'Remove from featured' : 'Mark as featured'}
            >
              <Star className={cn('h-4 w-4', project.featured && 'fill-warn')} />
            </button>
          </div>

          <div className="flex gap-1">
            <button
              onClick={() => onEdit(project)}
              className="rounded-lg p-1.5 text-muted hover:bg-brand-pale hover:text-brand transition-colors"
              aria-label={`Edit ${project.title}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => onDelete(project)}
              className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-bad transition-colors"
              aria-label={`Delete ${project.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Project form modal ───────────────────────────────────────────────────────

function ProjectFormModal({ open, onClose, onSave, initial, saving }) {
  const [form, setForm]   = useState(BLANK_FORM)
  const [err,  setErr]    = useState({})
  const [preview, setPreview] = useState(null)

  // Seed from initial when modal opens
  useEffect(() => {
    if (open) {
      setForm(initial ? toForm(initial) : BLANK_FORM)
      setErr({})
      setPreview(initial?.image_url || null)
    }
  }, [open, initial])

  const set = k => e => setForm(f => ({
    ...f,
    [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
  }))

  const handleImagePick = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErr(x => ({ ...x, image: 'Only JPEG, PNG, or WebP images.' }))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErr(x => ({ ...x, image: 'Image must be under 5 MB.' }))
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    setForm(f => ({ ...f, _imageFile: file }))
  }

  const validate = () => {
    const x = {}
    if (!form.title.trim())       x.title       = 'Project title is required.'
    if (!form.description.trim()) x.description = 'Short description is required.'
    if (!form.category)           x.category    = 'Please select a category.'
    if (form.link       && !/^https?:\/\//.test(form.link))       x.link       = 'Must start with http:// or https://'
    if (form.github_url && !/^https?:\/\//.test(form.github_url)) x.github_url = 'Must start with http:// or https://'
    return x
  }

  const submit = e => {
    e.preventDefault()
    const x = validate()
    setErr(x)
    if (Object.keys(x).length) return
    onSave(form)
  }

  const inputCls = hasErr => cn(
    'h-10 w-full rounded-lg border bg-white px-3.5 text-sm text-navy placeholder:text-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-brand/20',
    hasErr ? 'border-bad focus:border-bad' : 'border-line focus:border-brand'
  )

  const ErrMsg = ({ field }) => err[field] ? (
    <p className="mt-1 flex items-center gap-1 text-xs text-bad">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />{err[field]}
    </p>
  ) : null

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={initial ? 'Edit Project' : 'Add New Project'}
      subtitle="Showcase your work with clear details, technologies, and links."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="portfolio-form" loading={saving}>
            {initial ? 'Save Changes' : 'Save Project'}
          </Button>
        </>
      }
    >
      <form id="portfolio-form" onSubmit={submit} noValidate className="space-y-5">

        {/* Cover image */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">Cover image</label>
          <label className={cn(
            'flex h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-page/60 transition-colors overflow-hidden',
            preview ? 'border-brand' : 'border-line hover:border-brand/60 hover:bg-brand-pale/40'
          )}>
            {preview ? (
              <div className="relative h-full w-full">
                <img src={preview} alt="Preview" className="h-full w-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center bg-navy/55 opacity-0 transition-opacity hover:opacity-100">
                  <span className="rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-navy shadow-sm">Change image</span>
                </div>
              </div>
            ) : (
              <>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-pale text-brand">
                  <Upload className="h-4 w-4" />
                </span>
                <div className="text-center">
                  <span className="block text-xs font-semibold text-navy">Click to upload cover image</span>
                  <span className="block text-[11px] text-muted">JPEG, PNG, or WebP · max 5 MB</span>
                </div>
              </>
            )}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleImagePick} />
          </label>
          <ErrMsg field="image" />
        </div>

        {/* Title & Category */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-navy">
              Project title <span className="text-bad">*</span>
            </label>
            <input value={form.title} onChange={set('title')} placeholder="e.g. E-Commerce Website" className={inputCls(!!err.title)} />
            <ErrMsg field="title" />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-navy">
              Category <span className="text-bad">*</span>
            </label>
            <select value={form.category} onChange={set('category')} className={inputCls(!!err.category)}>
              <option value="">Select category…</option>
              {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <ErrMsg field="category" />
          </div>
        </div>

        {/* Short description */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">
            Short description <span className="text-bad">*</span>
          </label>
          <textarea
            value={form.description}
            onChange={set('description')}
            rows={2}
            placeholder="2–3 sentence summary of the project…"
            className={cn(inputCls(!!err.description), 'h-auto py-2.5 leading-relaxed')}
          />
          <ErrMsg field="description" />
        </div>

        {/* Detailed description */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">Detailed description <span className="font-normal text-muted">(optional)</span></label>
          <textarea
            value={form.detailed_description}
            onChange={set('detailed_description')}
            rows={3}
            placeholder="Describe the challenges, your approach, and results…"
            className={cn(inputCls(false), 'h-auto py-2.5 leading-relaxed')}
          />
        </div>

        {/* Technologies */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">Technologies used</label>
          <input
            value={form.tech_input}
            onChange={set('tech_input')}
            placeholder="React, Python, PostgreSQL (comma-separated)"
            className={inputCls(false)}
          />
          {form.tech_input && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {techFromInput(form.tech_input).map(t => (
                <span key={t} className="rounded-full bg-brand-pale px-2.5 py-0.5 text-xs font-semibold text-brand">{t}</span>
              ))}
            </div>
          )}
        </div>

        {/* URLs */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-navy">Live project URL</label>
            <input value={form.link} onChange={set('link')} placeholder="https://…" className={inputCls(!!err.link)} />
            <ErrMsg field="link" />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-navy">GitHub repository</label>
            <input value={form.github_url} onChange={set('github_url')} placeholder="https://github.com/…" className={inputCls(!!err.github_url)} />
            <ErrMsg field="github_url" />
          </div>
        </div>

        {/* Completion date */}
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-navy">Completion date</label>
          <input type="month" value={form.completion_date} onChange={set('completion_date')} className={inputCls(false)} />
        </div>

        {/* Featured */}
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-page/50 p-3.5 transition-colors hover:border-brand/40 hover:bg-brand-pale/30">
          <input type="checkbox" checked={form.featured} onChange={set('featured')} className="h-4 w-4 rounded border-line accent-brand focus:ring-brand" />
          <div>
            <p className="text-sm font-semibold text-navy">Mark as featured</p>
            <p className="text-xs text-muted">Featured projects are highlighted in your portfolio.</p>
          </div>
        </label>
      </form>
    </Modal>
  )
}

// ─── Project detail modal ─────────────────────────────────────────────────────

function ProjectDetailModal({ open, project, onClose, onEdit }) {
  if (!project) return null
  return (
    <Modal open={open} onClose={onClose} title={project.title}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => { onClose(); onEdit(project) }}>
            <Pencil className="h-4 w-4" /> Edit Project
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl">
          <Thumbnail project={project} className="h-48 w-full" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-pale px-2.5 py-0.5 text-xs font-semibold text-brand">
            {project.category}
          </span>
          {project.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warn/10 px-2.5 py-0.5 text-xs font-semibold text-warn">
              <Star className="h-3 w-3 fill-warn" /> Featured
            </span>
          )}
          {project.completion_date && (
            <span className="flex items-center gap-1 text-xs text-muted">
              <Calendar className="h-3.5 w-3.5" />{formatDate(project.completion_date)}
            </span>
          )}
        </div>

        <p className="text-sm leading-relaxed text-muted">{project.description}</p>

        {project.detailed_description && (
          <p className="text-sm leading-relaxed text-muted">{project.detailed_description}</p>
        )}

        {project.technologies.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Technologies</p>
            <div className="flex flex-wrap gap-1.5">
              {project.technologies.map(t => (
                <span key={t} className="rounded-full bg-brand-pale px-2.5 py-0.5 text-xs font-medium text-brand">{t}</span>
              ))}
            </div>
          </div>
        )}

        {(project.link || project.github_url) && (
          <div className="flex flex-wrap gap-3 border-t border-line pt-3">
            {project.link && (
              <a href={project.link} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-navy hover:bg-brand-pale transition-colors">
                <Globe className="h-4 w-4 text-brand" /> Live Project
              </a>
            )}
            {project.github_url && (
              <a href={project.github_url} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm font-semibold text-navy hover:bg-brand-pale transition-colors">
                <Github className="h-4 w-4" /> GitHub
              </a>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Portfolio() {
  const toast     = useToast()
  const { data: raw, loading, error, reload } = useAsync(getPortfolio)

  const [projects, setProjects]   = useState(null)   // local state; null = use server data
  const [form,     setForm]       = useState(null)   // null = form closed
  const [editing,  setEditing]    = useState(null)   // project being edited
  const [viewing,  setViewing]    = useState(null)   // project being viewed
  const [toDelete, setToDelete]   = useState(null)   // project pending delete
  const [saving,   setSaving]     = useState(false)
  const [deleting, setDeleting]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [search,   setSearch]     = useState('')
  const [category, setCategory]   = useState('All')

  const displayed = projects ?? normalise(raw)

  // ── stats ──
  const total    = displayed.length
  const featured = displayed.filter(p => p.featured).length
  const skills   = [...new Set(displayed.flatMap(p => p.technologies))].length

  // ── filtered list ──
  const filtered = useMemo(() => {
    let list = displayed
    if (category !== 'All') list = list.filter(p => p.category === category)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.technologies.some(t => t.toLowerCase().includes(q))
      )
    }
    return list
  }, [displayed, category, search])

  // ── open form ──
  const openAdd  = ()  => { setEditing(null); setForm(true) }
  const openEdit = (p) => { setViewing(null); setEditing(p); setForm(true) }

  // ── save (add or edit) ──
  const handleSave = async (formData) => {
    const tech = techFromInput(formData.tech_input)
    const payload = {
      title:               formData.title.trim(),
      description:         formData.description.trim(),
      detailed_description: formData.detailed_description?.trim() || null,
      technologies:        tech,
      link:                formData.link || null,
      github_url:          formData.github_url || null,
      completion_date:     formData.completion_date || null,
      featured:            formData.featured,
    }

    setSaving(true)
    try {
      let saved
      if (editing) {
        saved = await updatePortfolioItem(editing.id, payload)
        toast('Project updated.')
      } else {
        saved = await createPortfolioItem(payload)
        toast('Project added.')
      }

      // Handle image upload if a file was picked
      if (formData._imageFile && saved?.id) {
        try {
          await uploadPortfolioImage(saved.id, formData._imageFile)
        } catch { /* non-fatal */ }
      }

      setForm(null)
      setEditing(null)
      reload()
      setProjects(null)
    } catch (e) {
      toast(e.message || 'Failed to save project.', 'error')
    } finally {
      setSaving(false)
    }
  }

  // ── delete ──
  const handleDelete = async () => {
    setDeleting(true)
    try {
      if (!toDelete.id.startsWith('demo-')) {
        await deletePortfolioItem(toDelete.id)
      }
      const updated = displayed.filter(p => p.id !== toDelete.id)
      setProjects(updated)
      toast(`"${toDelete.title}" removed.`)
      setToDelete(null)
      if (!toDelete.id.startsWith('demo-')) reload()
    } catch (e) {
      toast(e.message || 'Failed to delete project.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  // ── toggle featured ──
  const toggleFeatured = async (project) => {
    const updated = displayed.map(p =>
      p.id === project.id ? { ...p, featured: !p.featured } : p
    )
    setProjects(updated)
    if (!project.id.startsWith('demo-')) {
      try {
        await updatePortfolioItem(project.id, { featured: !project.featured })
      } catch { reload() }
    }
  }

  // ── loading / error ──
  if (loading) return (
    <div className="animate-rise space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-72 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-10 w-32 animate-pulse rounded-lg bg-slate-200" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0,1,2].map(i => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0,1,2,3].map(i => <div key={i} className="h-72 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
    </div>
  )

  if (error) return (
    <ErrorState
      title="Could not load portfolio"
      text={error.message || 'Check that the backend is running.'}
      onRetry={reload}
    />
  )

  return (
    <div className="animate-rise space-y-6">

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">My Portfolio</h1>
          <p className="mt-1 text-sm text-muted">
            Showcase your work, highlight your expertise, and build trust with clients.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {total > 0 && (
            <span className="hidden rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-muted sm:inline">
              {total} project{total !== 1 ? 's' : ''}
            </span>
          )}
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Project
          </Button>
        </div>
      </div>

      {/* ── Stats ───────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={FolderKanban} label="Total projects"      value={total}    note="In your portfolio" />
        <StatCard icon={Star}         label="Featured projects"   value={featured} note="Highlighted work" />
        <StatCard icon={Code2}        label="Skills demonstrated" value={skills}   note="Unique technologies" />
      </div>

      {/* ── Portfolio tips ───────────────────────────────────────────── */}
      <div className="flex gap-3 overflow-hidden rounded-xl border border-line bg-white p-4 shadow-card">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-pale text-brand">
          <Lightbulb className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-bold text-navy">Build a Strong Portfolio</p>
          <ul className="mt-1.5 space-y-0.5 text-xs text-muted">
            <li className="flex items-start gap-1.5"><span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Add high-quality screenshots to make your projects stand out.</li>
            <li className="flex items-start gap-1.5"><span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Include all technologies and tools you used.</li>
            <li className="flex items-start gap-1.5"><span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />Provide GitHub or live project links whenever possible.</li>
          </ul>
        </div>
      </div>

      {/* ── Filter + search bar ──────────────────────────────────────── */}
      {total > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Category filters */}
          <div className="flex gap-1 overflow-x-auto pb-0.5">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  'shrink-0 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  category === cat
                    ? 'bg-brand text-white'
                    : 'text-muted hover:bg-brand-pale hover:text-navy'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
          {/* Search */}
          <div className="relative shrink-0 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search projects…"
              className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-navy">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Project gallery ──────────────────────────────────────────── */}
      {total === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-pale text-brand">
            <FolderKanban className="h-8 w-8" />
          </span>
          <h3 className="text-lg font-bold text-navy">Your portfolio is empty</h3>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Add your completed projects to demonstrate your skills and attract clients.
          </p>
          <Button className="mt-6" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add Your First Project
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <p className="font-semibold text-navy">No matching projects</p>
          <p className="mt-1 text-sm text-muted">Try a different category or search term.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => { setCategory('All'); setSearch('') }}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(p => (
            <ProjectCard
              key={p.id}
              project={p}
              onView={setViewing}
              onEdit={openEdit}
              onDelete={setToDelete}
              onToggleFeatured={toggleFeatured}
            />
          ))}
        </div>
      )}

      {/* ── Add / edit form modal ────────────────────────────────────── */}
      <ProjectFormModal
        open={!!form}
        onClose={() => { setForm(null); setEditing(null) }}
        onSave={handleSave}
        initial={editing}
        saving={saving}
      />

      {/* ── Project detail modal ─────────────────────────────────────── */}
      <ProjectDetailModal
        open={!!viewing}
        project={viewing}
        onClose={() => setViewing(null)}
        onEdit={openEdit}
      />

      {/* ── Delete confirm ───────────────────────────────────────────── */}
      <ConfirmDialog
        open={!!toDelete}
        danger
        title="Delete project?"
        text={`"${toDelete?.title}" will be permanently removed from your portfolio.`}
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
