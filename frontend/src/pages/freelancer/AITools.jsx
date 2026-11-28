import { useState } from 'react'
import {
  AlertCircle, BookOpen, Bot, Brain, CheckCircle2,
  ChevronDown, ChevronRight, ChevronUp, Clipboard,
  Edit3, FileText, Lightbulb, MessageSquare, Search,
  Sparkles, Target, User, Wrench, X,
} from 'lucide-react'
import {
  Badge, Button, Card, Modal, cn, useToast,
} from '../../components/ui'

// ─── Demo data reused from existing pages ─────────────────────────────────────

const DEMO_SKILLS  = ['React', 'JavaScript', 'Python', 'SQL', 'Tailwind CSS']
const DEMO_PROJECTS_SHORT = [
  { id: 'dp1', title: 'React E-Commerce Website',         skills: ['React', 'JavaScript', 'Tailwind CSS'] },
  { id: 'dp2', title: 'AI-Based Student Performance Prediction', skills: ['Python', 'Machine Learning', 'Pandas'] },
  { id: 'dp3', title: 'REST API Development',             skills: ['Python', 'FastAPI', 'PostgreSQL'] },
  { id: 'dp4', title: 'University Management System',     skills: ['React', 'Python', 'SQL', 'Database Design'] },
  { id: 'dp5', title: 'Data Analysis Dashboard',          skills: ['Python', 'Pandas', 'JavaScript'] },
]

const RECENT_ACTIVITY = [
  { icon: FileText,     label: 'Proposal draft prepared',    time: '2 hours ago',  tool: 'AI Proposal Generator' },
  { icon: Edit3,        label: 'Cover letter improved',       time: 'Yesterday',    tool: 'Cover Letter Improver' },
  { icon: Search,       label: 'Project requirements reviewed', time: '3 days ago', tool: 'Requirement Analyzer' },
  { icon: Wrench,       label: 'Skills comparison completed', time: '5 days ago',  tool: 'Skill Gap Analyzer' },
]

// ─── helpers ───────────────────────────────────────────────────────────────────

const TONES = ['Professional', 'Friendly', 'Confident']
const GOALS = ['Professional', 'Concise', 'Persuasive']
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced']

function copyToClipboard(text, toast) {
  navigator.clipboard?.writeText(text)
    .then(() => toast('Copied to clipboard.'))
    .catch(() => toast('Copy failed — select the text manually.', 'error'))
}

function DemoLabel() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-warn/30 px-2 py-0.5 text-[11px] font-semibold text-warn">
      <Bot className="h-3 w-3" /> Demo output
    </span>
  )
}

function ToolShell({ title, icon: Icon, onClose, children }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-pale text-brand">
            <Icon className="h-4 w-4" />
          </span>
          <h2 className="font-bold text-navy">{title}</h2>
        </div>
        <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-brand-pale hover:text-navy transition-colors">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-5">{children}</div>
    </div>
  )
}

const textareaBase = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20'
const inputBase   = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20'
const selectBase  = 'h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20'

// ─── Tool 1: Proposal Generator ────────────────────────────────────────────────

function ProposalGenerator({ onClose }) {
  const toast = useToast()
  const [form, setForm] = useState({ title: '', desc: '', skills: '', reqs: '', exp: '', tone: 'Professional' })
  const [result, setResult] = useState('')
  const [err,  setErr]  = useState({})
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const generate = e => {
    e.preventDefault()
    const x = {}
    if (!form.title.trim()) x.title = 'Enter the project title.'
    if (!form.desc.trim())  x.desc  = 'Enter a project description.'
    setErr(x); if (Object.keys(x).length) return

    const tone = form.tone === 'Friendly' ? 'warm and approachable' : form.tone === 'Confident' ? 'confident and results-focused' : 'professional and structured'
    const skills = form.skills.trim() || DEMO_SKILLS.join(', ')
    const proposal = `Dear ${form.reqs.trim() ? 'Team' : 'Hiring Manager'},

I am excited to apply for the "${form.title.trim()}" project. Having reviewed your requirements, I am confident that my skills and experience make me an excellent fit for this work.

${form.desc.trim() ? `Regarding your project: ${form.desc.trim().slice(0, 120)}...` : ''}

My relevant technical skills include ${skills}. ${form.exp.trim() ? form.exp.trim() : 'I have delivered similar projects successfully and can maintain the same high standard for your team.'}

I will ensure timely delivery, clear communication at every milestone, and a final product that exceeds your expectations. I am happy to discuss the requirements in more detail at your convenience.

Looking forward to working with you.

Best regards`
    setResult(proposal)
  }

  return (
    <ToolShell title="AI Proposal Generator" icon={FileText} onClose={onClose}>
      <form onSubmit={generate} noValidate className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-navy">Project Title <span className="text-bad">*</span></label>
            <input value={form.title} onChange={set('title')} placeholder="e.g. E-Commerce Website" className={inputBase} />
            {err.title && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3 w-3" />{err.title}</p>}
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-navy">Tone</label>
            <select value={form.tone} onChange={set('tone')} className={selectBase}>
              {TONES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Project Description <span className="text-bad">*</span></label>
          <textarea value={form.desc} onChange={set('desc')} rows={3} placeholder="What does the client need?" className={cn(textareaBase, 'resize-none')} />
          {err.desc && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3 w-3" />{err.desc}</p>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-navy">Your Relevant Skills</label>
            <input value={form.skills} onChange={set('skills')} placeholder={DEMO_SKILLS.slice(0,3).join(', ')} className={inputBase} />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-navy">Your Relevant Experience</label>
            <input value={form.exp} onChange={set('exp')} placeholder="e.g. 2 years building React apps" className={inputBase} />
          </div>
        </div>
        <Button type="submit" className="w-full"><Sparkles className="h-4 w-4" /> Generate Proposal</Button>
      </form>

      {result && (
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <DemoLabel />
            <div className="flex gap-1">
              <button onClick={() => copyToClipboard(result, toast)} className="flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:bg-brand-pale hover:text-brand transition-colors">
                <Clipboard className="h-3.5 w-3.5" /> Copy
              </button>
              <button onClick={() => setResult('')} className="flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:bg-red-50 hover:text-bad transition-colors">
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
          </div>
          <textarea value={result} onChange={e => setResult(e.target.value)} rows={12}
            className={cn(textareaBase, 'font-mono text-xs leading-relaxed')} />
          <p className="text-[11px] text-muted">You can edit the generated text above before copying.</p>
        </div>
      )}
    </ToolShell>
  )
}

// ─── Tool 2: Cover Letter Improver ─────────────────────────────────────────────

function CoverLetterImprover({ onClose }) {
  const toast = useToast()
  const [original, setOriginal] = useState('')
  const [goal,     setGoal]     = useState('Professional')
  const [result,   setResult]   = useState('')
  const [err,      setErr]      = useState('')

  const improve = e => {
    e.preventDefault()
    if (!original.trim() || original.trim().length < 30) return setErr('Enter at least 30 characters of your cover letter.')
    setErr('')
    const improvements = {
      Professional: `I am writing to express my strong interest in this project. With ${original.length > 100 ? 'extensive' : 'solid'} experience in relevant technologies, I am confident in my ability to deliver exceptional results.\n\n${original.trim()}\n\nI look forward to discussing how my technical expertise and dedication to quality can contribute to the success of your project.`,
      Concise:      `${original.trim().split('.').slice(0, 3).join('. ')}. I will deliver this project on time with clean, well-documented code and clear communication throughout.`,
      Persuasive:   `Your project is exactly the kind of challenge I excel at. ${original.trim()}\n\nChoosing me means choosing a developer who treats every project as their own — with genuine care for quality and your success.`,
    }
    setResult(improvements[goal])
  }

  return (
    <ToolShell title="Cover Letter Improver" icon={Edit3} onClose={onClose}>
      <form onSubmit={improve} noValidate className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Your Cover Letter <span className="text-bad">*</span></label>
          <textarea value={original} onChange={e => { setOriginal(e.target.value); setErr('') }} rows={6}
            placeholder="Paste your existing cover letter here…" className={cn(textareaBase, 'resize-none')} />
          {err && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3 w-3" />{err}</p>}
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Improvement Goal</label>
          <div className="flex gap-2">
            {GOALS.map(g => (
              <button key={g} type="button" onClick={() => setGoal(g)}
                className={cn('flex-1 rounded-lg border py-2 text-xs font-semibold transition-colors',
                  goal === g ? 'border-brand bg-brand text-white' : 'border-line text-muted hover:border-brand hover:text-brand')}>
                {g}
              </button>
            ))}
          </div>
        </div>
        <Button type="submit" className="w-full"><Sparkles className="h-4 w-4" /> Improve Cover Letter</Button>
      </form>

      {result && (
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <DemoLabel />
            <div className="flex gap-1">
              <button onClick={() => copyToClipboard(result, toast)} className="flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:bg-brand-pale hover:text-brand transition-colors"><Clipboard className="h-3.5 w-3.5" />Copy</button>
              <button onClick={() => setResult('')} className="flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-muted hover:bg-red-50 hover:text-bad transition-colors"><X className="h-3.5 w-3.5" />Clear</button>
            </div>
          </div>
          <textarea value={result} onChange={e => setResult(e.target.value)} rows={8}
            className={cn(textareaBase, 'font-mono text-xs leading-relaxed')} />
        </div>
      )}
    </ToolShell>
  )
}

// ─── Tool 3: Profile Optimizer ─────────────────────────────────────────────────

function ProfileOptimizer({ onClose }) {
  const suggestions = [
    { area: 'Professional Headline', icon: User,    status: 'warn',    text: 'Add a clear headline like "Full-Stack Developer · React & Python". A strong headline increases proposal views by 40%.' },
    { area: 'Bio / Description',     icon: FileText, status: 'ok',     text: 'Your bio is detailed and well written. Consider adding a sentence about your availability and preferred project types.' },
    { area: 'Skills',                icon: Wrench,  status: 'warn',    text: `You have ${DEMO_SKILLS.length} skills listed. Adding TypeScript, Next.js, and Docker would expand your project eligibility.` },
    { area: 'Portfolio',             icon: Target,  status: 'bad',     text: 'Your portfolio has fewer than 4 projects. Clients strongly prefer freelancers with 4+ portfolio samples.' },
    { area: 'GitHub / LinkedIn',     icon: Brain,   status: 'ok',      text: 'Social links are present. Keeping your GitHub active with public repositories builds trust.' },
  ]
  const statusColor = { ok: 'text-ok bg-emerald-50', warn: 'text-warn bg-amber-50', bad: 'text-bad bg-red-50' }
  const statusLabel = { ok: 'Good',    warn: 'Improve',  bad: 'Missing' }

  return (
    <ToolShell title="Profile Optimizer" icon={User} onClose={onClose}>
      <div className="mb-4 rounded-lg border border-dashed border-warn/60 bg-amber-50 px-3 py-2 text-xs text-amber-700">
        <DemoLabel /> &nbsp;Suggestions are illustrative and based on demo profile data.
      </div>
      <div className="space-y-3">
        {suggestions.map(s => {
          const Icon = s.icon
          return (
            <div key={s.area} className="flex items-start gap-3 rounded-xl border border-line bg-white p-4">
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm', statusColor[s.status])}>
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-bold text-navy">{s.area}</p>
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', statusColor[s.status])}>{statusLabel[s.status]}</span>
                </div>
                <p className="text-xs text-muted">{s.text}</p>
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" to="/freelancer/profile/edit" onClick={onClose}><User className="h-3.5 w-3.5" />Edit Profile</Button>
        <Button size="sm" variant="outline" to="/freelancer/skills" onClick={onClose}><Wrench className="h-3.5 w-3.5" />Manage Skills</Button>
        <Button size="sm" variant="outline" to="/freelancer/portfolio" onClick={onClose}><Target className="h-3.5 w-3.5" />Add Portfolio</Button>
      </div>
    </ToolShell>
  )
}

// ─── Tool 4: Project Requirement Analyzer ──────────────────────────────────────

function RequirementAnalyzer({ onClose }) {
  const [desc,   setDesc]   = useState('')
  const [result, setResult] = useState(null)
  const [err,    setErr]    = useState('')

  const analyze = e => {
    e.preventDefault()
    if (!desc.trim() || desc.trim().length < 30) return setErr('Enter at least 30 characters of a project description.')
    setErr('')
    const words = desc.toLowerCase()
    const hasML = words.includes('machine learning') || words.includes('predict') || words.includes('model')
    const hasFE = words.includes('react') || words.includes('frontend') || words.includes('ui')
    const hasBE = words.includes('api') || words.includes('backend') || words.includes('flask') || words.includes('fastapi')
    setResult({
      overview:      `A ${hasML ? 'machine learning' : hasFE ? 'frontend web' : hasBE ? 'backend API' : 'technical'} project requiring structured development across ${hasFE && hasBE ? 'full-stack' : hasML ? 'data science' : 'software engineering'} domains.`,
      skills:        hasML ? ['Python', 'Scikit-learn', 'Pandas', 'REST API'] : hasFE ? ['React', 'JavaScript', 'CSS/Tailwind', 'REST API'] : hasBE ? ['Python', 'FastAPI/Flask', 'SQL', 'JWT Auth'] : ['Software Architecture', 'Version Control', 'Testing'],
      deliverables:  ['Working implementation with documentation', 'Clean, well-commented code', 'Basic testing or QA verification', 'Deployment or handoff notes'],
      complexity:    desc.length > 300 ? 'High — multiple interconnected components.' : desc.length > 150 ? 'Medium — clear scope with some complexity.' : 'Low to Medium — focused scope.',
      clarify:       ['Exact technology stack preferences', 'Timeline and milestone breakdown', 'Hosting / deployment environment', 'Existing codebase or starting from scratch?'],
    })
  }

  return (
    <ToolShell title="Project Requirement Analyzer" icon={Search} onClose={onClose}>
      <form onSubmit={analyze} noValidate className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Project Description <span className="text-bad">*</span></label>
          <textarea value={desc} onChange={e => { setDesc(e.target.value); setErr('') }} rows={6}
            placeholder="Paste the project description from Browse Projects here…" className={cn(textareaBase, 'resize-none')} />
          {err && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3 w-3" />{err}</p>}
        </div>
        <Button type="submit" className="w-full"><Sparkles className="h-4 w-4" /> Analyze Requirements</Button>
      </form>

      {result && (
        <div className="mt-5 space-y-4">
          <DemoLabel />
          {[
            { title: '📋 Project Overview',       content: result.overview },
            { title: '🛠 Required Skills',        content: null, list: result.skills },
            { title: '📦 Expected Deliverables',  content: null, list: result.deliverables },
            { title: '⚡ Estimated Complexity',    content: result.complexity },
            { title: '❓ Clarify With Client',     content: null, list: result.clarify },
          ].map(s => (
            <div key={s.title} className="rounded-xl border border-line bg-white p-4">
              <p className="mb-2 text-sm font-bold text-navy">{s.title}</p>
              {s.content && <p className="text-sm text-muted">{s.content}</p>}
              {s.list && (
                <ul className="space-y-1">
                  {s.list.map(item => (
                    <li key={item} className="flex items-start gap-2 text-sm text-muted">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />{item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  )
}

// ─── Tool 5: Skill Gap Analyzer ────────────────────────────────────────────────

function SkillGapAnalyzer({ onClose }) {
  const [selProject, setSelProject] = useState('')
  const [custom,     setCustom]     = useState('')
  const [result,     setResult]     = useState(null)
  const [err,        setErr]        = useState('')

  const analyze = e => {
    e.preventDefault()
    const proj = DEMO_PROJECTS_SHORT.find(p => p.id === selProject)
    if (!proj && !custom.trim()) return setErr('Select a demo project or enter project skills manually.')
    setErr('')

    const projectSkills = proj ? proj.skills
      : custom.split(',').map(s => s.trim()).filter(Boolean)

    const myLower  = DEMO_SKILLS.map(s => s.toLowerCase())
    const matched  = projectSkills.filter(s => myLower.includes(s.toLowerCase()))
    const missing  = projectSkills.filter(s => !myLower.includes(s.toLowerCase()))

    const pct = projectSkills.length > 0 ? Math.round((matched.length / projectSkills.length) * 100) : 0

    const learn = missing.map(skill => {
      const map = {
        'machine learning': 'freeCodeCamp ML course or Coursera Andrew Ng ML',
        'fastapi': 'FastAPI official docs — takes 1–2 weeks',
        'postgresql': 'PostgreSQL tutorial on pgexercises.com',
        'database design': 'Stanford DB course on Coursera',
        'docker': 'Docker Getting Started guide + YouTube tutorials',
        'pandas': 'Kaggle Python course (free, 3–5 days)',
      }
      return { skill, resource: map[skill.toLowerCase()] || `Search "Learn ${skill} for beginners"` }
    })

    setResult({ projectSkills, matched, missing, pct, projectTitle: proj?.title || 'Custom Project', learn })
  }

  return (
    <ToolShell title="Skill Gap Analyzer" icon={Brain} onClose={onClose}>
      <form onSubmit={analyze} noValidate className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Your Skills (from profile)</label>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_SKILLS.map(s => (
              <span key={s} className="rounded-full bg-emerald-50 border border-ok/20 px-2.5 py-0.5 text-xs font-medium text-ok">{s}</span>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Select Demo Project</label>
          <select value={selProject} onChange={e => { setSelProject(e.target.value); setCustom(''); setErr('') }} className={selectBase}>
            <option value="">— Select a project —</option>
            {DEMO_PROJECTS_SHORT.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Or Enter Project Skills Manually</label>
          <input value={custom} onChange={e => { setCustom(e.target.value); setSelProject(''); setErr('') }}
            placeholder="e.g. Python, FastAPI, PostgreSQL" className={inputBase} />
          {err && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3 w-3" />{err}</p>}
        </div>

        <Button type="submit" className="w-full"><Sparkles className="h-4 w-4" /> Analyze Skill Gap</Button>
      </form>

      {result && (
        <div className="mt-5 space-y-4">
          <div className="flex items-center gap-3">
            <DemoLabel />
            <span className="text-sm font-bold text-navy">{result.pct}% match for "{result.projectTitle}"</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${result.pct}%` }} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-ok/20 bg-emerald-50 p-3">
              <p className="mb-1.5 text-xs font-bold text-ok">✓ Matched Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {result.matched.length
                  ? result.matched.map(s => <span key={s} className="rounded-full bg-white border border-ok/30 px-2 py-0.5 text-xs font-medium text-ok">{s}</span>)
                  : <span className="text-xs text-muted">None yet</span>}
              </div>
            </div>
            <div className="rounded-xl border border-warn/20 bg-amber-50 p-3">
              <p className="mb-1.5 text-xs font-bold text-warn">✗ Missing Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {result.missing.length
                  ? result.missing.map(s => <span key={s} className="rounded-full bg-white border border-warn/30 px-2 py-0.5 text-xs font-medium text-warn">{s}</span>)
                  : <span className="text-xs font-semibold text-ok">All skills matched!</span>}
              </div>
            </div>
          </div>

          {result.learn.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-navy">Learning Suggestions</p>
              <div className="space-y-2">
                {result.learn.map(l => (
                  <div key={l.skill} className="rounded-lg border border-line bg-white p-3">
                    <p className="text-xs font-bold text-navy">{l.skill}</p>
                    <p className="mt-0.5 text-xs text-muted">{l.resource}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button size="sm" variant="outline" to="/freelancer/skills" onClick={onClose}>
            <Wrench className="h-3.5 w-3.5" /> Manage My Skills
          </Button>
        </div>
      )}
    </ToolShell>
  )
}

// ─── Tool 6: Interview Preparation ────────────────────────────────────────────

function InterviewPrep({ onClose }) {
  const [title,      setTitle]      = useState('')
  const [selProject, setSelProject] = useState('')
  const [difficulty, setDifficulty] = useState('Intermediate')
  const [questions,  setQuestions]  = useState(null)
  const [revealed,   setRevealed]   = useState({})
  const [err,        setErr]        = useState('')

  const generate = e => {
    e.preventDefault()
    const proj = DEMO_PROJECTS_SHORT.find(p => p.id === selProject)
    const projectTitle = proj?.title || title.trim()
    if (!projectTitle) return setErr('Select a demo project or enter a project title.')
    setErr('')
    setRevealed({})

    const beginner = [
      { q: `What is your experience with ${proj?.skills?.[0] || 'the main technology'} and how have you used it in past projects?`, a: 'Describe a specific project, the problem you solved, and the outcome. Mention any metrics if available.' },
      { q: 'How do you handle unclear or changing project requirements mid-development?', a: 'Mention clear communication, documenting changes, and agreeing on scope before starting new work.' },
      { q: 'What does your typical development process look like from start to finish?', a: 'Walk through planning, design, development, testing, and delivery. Show structure and professionalism.' },
    ]
    const intermediate = [
      { q: `Describe a technical challenge you faced with ${proj?.skills?.[0] || 'a similar project'} and how you resolved it.`, a: 'Use the STAR method: Situation, Task, Action, Result. Be specific and honest.' },
      { q: `How would you approach performance optimisation for "${projectTitle}"?`, a: 'Mention profiling, caching, lazy loading, database query optimisation, and monitoring.' },
      { q: 'How do you ensure code quality and maintainability in your projects?', a: 'Mention code reviews, linting, documentation, meaningful naming, and testing strategies.' },
    ]
    const expert = [
      { q: `How would you architect "${projectTitle}" for scalability and future growth?`, a: 'Discuss separation of concerns, API design, caching layers, horizontal scaling strategies, and monitoring.' },
      { q: `What security considerations are most critical for "${projectTitle}"?`, a: 'Cover authentication, input validation, SQL injection prevention, CORS policy, and secure secret management.' },
      { q: 'How do you balance technical debt against delivering features quickly for a client?', a: 'Prioritise critical technical debt, communicate trade-offs clearly, and schedule refactoring alongside feature work.' },
    ]

    const pools = { Beginner: beginner, Intermediate: intermediate, Expert: expert }
    setQuestions({ title: projectTitle, list: pools[difficulty] })
  }

  const toggleReveal = idx => setRevealed(prev => ({ ...prev, [idx]: !prev[idx] }))

  return (
    <ToolShell title="AI Interview Preparation" icon={MessageSquare} onClose={onClose}>
      <form onSubmit={generate} noValidate className="space-y-4">
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Select Demo Project</label>
          <select value={selProject} onChange={e => { setSelProject(e.target.value); setTitle(''); setErr('') }} className={selectBase}>
            <option value="">— Select a project —</option>
            {DEMO_PROJECTS_SHORT.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Or Enter Project Title</label>
          <input value={title} onChange={e => { setTitle(e.target.value); setSelProject(''); setErr('') }}
            placeholder="e.g. Mobile App Development" className={inputBase} />
          {err && <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3 w-3" />{err}</p>}
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-semibold text-navy">Difficulty</label>
          <div className="flex gap-2">
            {DIFFICULTIES.map(d => (
              <button key={d} type="button" onClick={() => setDifficulty(d)}
                className={cn('flex-1 rounded-lg border py-2 text-xs font-semibold transition-colors',
                  difficulty === d ? 'border-brand bg-brand text-white' : 'border-line text-muted hover:border-brand hover:text-brand')}>
                {d}
              </button>
            ))}
          </div>
        </div>
        <Button type="submit" className="w-full"><Sparkles className="h-4 w-4" /> Generate Questions</Button>
      </form>

      {questions && (
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-2">
            <DemoLabel />
            <span className="text-xs font-semibold text-navy">{questions.title} · {difficulty}</span>
          </div>
          {questions.list.map((item, i) => (
            <div key={i} className="rounded-xl border border-line bg-white p-4">
              <p className="text-sm font-semibold text-navy">{i + 1}. {item.q}</p>
              {!revealed[i] ? (
                <button onClick={() => toggleReveal(i)} className="mt-2 flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                  <ChevronDown className="h-3.5 w-3.5" /> Show answer guidance
                </button>
              ) : (
                <>
                  <div className="mt-2 rounded-lg border border-brand/20 bg-brand-pale/40 px-3 py-2 text-xs text-muted">
                    <span className="font-bold text-navy">Answer guidance: </span>{item.a}
                  </div>
                  <button onClick={() => toggleReveal(i)} className="mt-1 flex items-center gap-1 text-xs font-semibold text-muted hover:text-navy">
                    <ChevronUp className="h-3.5 w-3.5" /> Hide
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </ToolShell>
  )
}

// ─── Tool cards config ─────────────────────────────────────────────────────────

const TOOLS = [
  { id: 'proposal',    icon: FileText,     title: 'AI Proposal Generator',           desc: 'Generate professional proposals tailored to any project in seconds.',       premium: false,  Component: ProposalGenerator },
  { id: 'cover',       icon: Edit3,        title: 'Cover Letter Improver',            desc: 'Transform an average cover letter into a compelling, polished pitch.',       premium: false,  Component: CoverLetterImprover },
  { id: 'profile',     icon: User,         title: 'Profile Optimizer',                desc: 'Get actionable suggestions to improve your freelancer profile score.',       premium: false,  Component: ProfileOptimizer },
  { id: 'requirements',icon: Search,       title: 'Project Requirement Analyzer',     desc: 'Understand project scope, complexity, and what to clarify before bidding.',  premium: false,  Component: RequirementAnalyzer },
  { id: 'skillgap',    icon: Brain,        title: 'Skill Gap Analyzer',               desc: 'See exactly which skills you have and what to learn for a target project.',  premium: false,  Component: SkillGapAnalyzer },
  { id: 'interview',   icon: MessageSquare,title: 'Interview Preparation',            desc: 'Practice client discussion questions and reveal guided answers.',             premium: true,   Component: InterviewPrep },
]

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function AITools() {
  const [openTool, setOpenTool] = useState(null)

  const activeTool = TOOLS.find(t => t.id === openTool)

  return (
    <div className="animate-rise space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-brand px-3 py-0.5 text-xs font-bold text-white">
              <Bot className="h-3 w-3" /> AI-Powered Workspace
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">AI Tools</h1>
          <p className="mt-1 text-sm text-muted">
            Smart tools to help you write better proposals, improve your profile, and work more efficiently.
          </p>
        </div>
      </div>

      {/* Demo notice */}
      <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-brand/40 bg-brand-pale/60 px-4 py-3 text-sm text-brand">
        <Bot className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <span className="font-bold">Demo mode.</span>{' '}
          These tools use template-based generation. Real AI processing will be enabled after the Python backend integration is complete.
        </div>
      </div>

      {/* Tool grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map(tool => {
          const Icon = tool.icon
          return (
            <Card key={tool.id} className="flex flex-col gap-3 p-5 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-pale text-brand">
                  <Icon className="h-5 w-5" />
                </span>
                {tool.premium && (
                  <span className="rounded-full bg-amber-50 border border-warn/30 px-2 py-0.5 text-[10px] font-bold text-warn">Premium</span>
                )}
              </div>
              <div>
                <p className="font-bold text-navy">{tool.title}</p>
                <p className="mt-1 text-sm text-muted">{tool.desc}</p>
              </div>
              <Button variant="outline" size="sm" className="mt-auto w-full" onClick={() => setOpenTool(tool.id)}>
                Open Tool <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </Card>
          )
        })}
      </div>

      {/* Recent activity */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-navy">Recent AI Activity</h3>
          <span className="text-xs text-muted">Demo history</span>
        </div>
        <div className="space-y-2">
          {RECENT_ACTIVITY.map((a, i) => {
            const Icon = a.icon
            return (
              <div key={i} className="flex items-center gap-3 rounded-lg p-2 hover:bg-page transition-colors">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-pale text-brand shrink-0">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-navy truncate">{a.label}</p>
                  <p className="text-xs text-muted">{a.tool}</p>
                </div>
                <span className="text-xs text-muted shrink-0">{a.time}</span>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Tool modal */}
      <Modal
        open={!!openTool}
        onClose={() => setOpenTool(null)}
        title=""
      >
        {activeTool && (
          <activeTool.Component onClose={() => setOpenTool(null)} />
        )}
      </Modal>
    </div>
  )
}
