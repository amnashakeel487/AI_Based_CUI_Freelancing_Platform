/**
 * Client Settings — /client/settings
 *
 * Four sections mirroring the freelancer Settings page design:
 *   A. Personal Information  — GET/PUT /account/client/profile
 *   B. Account Security      — supabase.auth.updateUser (password change)
 *   C. Notifications         — toggle preferences (frontend state only)
 *   D. Account Management    — account info + sign out
 *
 * API: GET  /api/v1/account/client/profile
 *      PUT  /api/v1/account/client/profile
 *      Password: existing updatePassword() from authService.js
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle, Bell, CheckCircle2, Eye, EyeOff,
  Lock, Shield, Sparkles, UserCog,
} from 'lucide-react'
import { Button, Card, cn, useToast } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { passwordIssues } from '../../utils/validate'
import { updatePassword } from '../../services/authService'
import { get, put } from '../../services/api'
import { clearApiCache } from '../../services/api'

// ── constants ─────────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: 'personal',  label: 'Personal Information', icon: UserCog },
  { id: 'security',  label: 'Account Security',      icon: Shield },
  { id: 'notifs',    label: 'Notifications',          icon: Bell },
  { id: 'account',   label: 'Account Management',     icon: Lock },
]

// ── reusable small components ─────────────────────────────────────────────────

const inputCls = (err) => cn(
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20',
  err ? 'border-bad focus:border-bad' : 'border-line focus:border-brand',
)

function FieldError({ msg }) {
  return msg
    ? <p className="mt-1 flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{msg}</p>
    : null
}

function LabelRow({ label, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-navy">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  )
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2.5 hover:bg-page transition-colors">
      <div className="flex-1">
        <p className="text-sm font-semibold text-navy">{label}</p>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
      <div
        onClick={onChange}
        className={cn(
          'relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors',
          checked ? 'bg-brand' : 'bg-slate-200',
        )}
      >
        <span className={cn(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0.5',
        )} />
      </div>
    </label>
  )
}

function SectionCard({ title, children, footer }) {
  return (
    <div className="rounded-xl border border-line bg-white shadow-card">
      {title && (
        <div className="border-b border-line px-6 py-4">
          <h3 className="font-bold text-navy">{title}</h3>
        </div>
      )}
      <div className="space-y-4 px-6 py-5">{children}</div>
      {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
    </div>
  )
}

// ── Section A: Personal Information ──────────────────────────────────────────

const CLIENT_TYPES = ['Individual', 'Student project team', 'Organization']
const CLIENT_CATEGORIES = [
  'Web Development', 'Mobile Apps', 'UI/UX Design',
  'Data & AI', 'Writing', 'Multimedia',
]

function PersonalSection() {
  const toast   = useToast()
  const { user } = useAuth()

  const [form,    setForm]    = useState({
    full_name: '', phone: '', city: '', headline: '', bio: '',
    client_type: 'Individual', organization_name: '', preferred_categories: [],
  })
  const [saved,   setSaved]   = useState(null)   // last-saved snapshot for Cancel
  const [loading, setLoading] = useState(true)
  const [busy,    setBusy]    = useState(false)
  const [err,     setErr]     = useState({})

  useEffect(() => {
    get('/account/client/profile')
      .then(d => {
        const snap = {
          full_name:            d.full_name            ?? '',
          phone:                d.phone                ?? '',
          city:                 d.city                 ?? '',
          headline:             d.headline             ?? '',
          bio:                  d.bio                  ?? '',
          client_type:          d.client_type          ?? 'Individual',
          organization_name:    d.organization_name    ?? '',
          preferred_categories: Array.isArray(d.preferred_categories) ? d.preferred_categories : [],
        }
        setForm(snap)
        setSaved(snap)
      })
      .catch(() => {
        // Fall back to auth context
        const snap = {
          full_name:            user?.full_name         ?? '',
          phone:                user?.phone             ?? '',
          city:                 user?.city              ?? '',
          headline:             user?.headline          ?? '',
          bio:                  user?.bio               ?? '',
          client_type:          user?.client_type       ?? 'Individual',
          organization_name:    user?.organization_name ?? '',
          preferred_categories: Array.isArray(user?.preferred_categories) ? user.preferred_categories : [],
        }
        setForm(snap)
        setSaved(snap)
      })
      .finally(() => setLoading(false))
  }, [user])

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  const toggleCat = c => setForm(f => ({
    ...f,
    preferred_categories: f.preferred_categories.includes(c)
      ? f.preferred_categories.filter(x => x !== c)
      : [...f.preferred_categories, c],
  }))

  const save = async e => {
    e.preventDefault()
    const x = {}
    if (!form.full_name.trim()) x.full_name = 'Full name is required.'
    if (form.client_type === 'Organization' && !form.organization_name.trim()) {
      x.organization_name = 'Organization name is required.'
    }
    setErr(x)
    if (Object.keys(x).length) return

    setBusy(true)
    try {
      await put('/account/client/profile', {
        full_name:            form.full_name.trim(),
        phone:                form.phone.trim()             || null,
        city:                 form.city.trim()              || null,
        headline:             form.headline.trim()          || null,
        bio:                  form.bio.trim()               || null,
        client_type:          form.client_type              || null,
        organization_name:    form.organization_name.trim() || null,
        preferred_categories: form.preferred_categories,
      })
      clearApiCache()
      setSaved({ ...form })
      toast('Profile updated successfully.')
    } catch (err) {
      toast(err?.message ?? 'Failed to update profile.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const cancel = () => { if (saved) setForm({ ...saved }); setErr({}) }

  if (loading) return (
    <SectionCard title="Personal Information">
      <div className="space-y-3">{[1,2,3].map(i => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />
      ))}</div>
    </SectionCard>
  )

  return (
    <SectionCard title="Personal Information"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={cancel}>Cancel</Button>
          <Button size="sm" loading={busy} onClick={save}>Save Changes</Button>
        </div>
      }>
      <div className="grid gap-4 sm:grid-cols-2">
        <LabelRow label="Full Name *">
          <input value={form.full_name} onChange={set('full_name')} className={inputCls(err.full_name)} placeholder="Your full name" />
          <FieldError msg={err.full_name} />
        </LabelRow>
        <LabelRow label="Email Address" hint="Managed by authentication — cannot be changed here.">
          <input value={user?.email ?? ''} readOnly disabled className={cn(inputCls(false), 'cursor-not-allowed bg-slate-50 text-muted')} />
        </LabelRow>
        <LabelRow label="Phone Number">
          <input value={form.phone} onChange={set('phone')} placeholder="+92 300 0000000" className={inputCls(false)} />
        </LabelRow>
        <LabelRow label="City">
          <input value={form.city} onChange={set('city')} placeholder="e.g. Lahore" className={inputCls(false)} />
        </LabelRow>
        <LabelRow label="Client Type">
          <select value={form.client_type} onChange={set('client_type')} className={inputCls(false)}>
            {CLIENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </LabelRow>
        <LabelRow label={form.client_type === 'Organization' ? 'Organization Name *' : 'Organization / Team Name'}>
          <input
            value={form.organization_name}
            onChange={set('organization_name')}
            placeholder="e.g. CUI Software Society"
            className={inputCls(err.organization_name)}
          />
          <FieldError msg={err.organization_name} />
        </LabelRow>
      </div>
      <LabelRow label="Professional Headline" hint="Shown when freelancers view your profile.">
        <input value={form.headline} onChange={set('headline')} placeholder="e.g. Project Manager, CUI Research Lab" className={inputCls(false)} />
      </LabelRow>
      <LabelRow label="About / Bio" hint="Optional short description of your team or organization.">
        <textarea rows={3} value={form.bio} onChange={set('bio')}
          placeholder="Briefly describe what kinds of projects you post…"
          className={cn(inputCls(false), 'h-auto py-2.5 leading-relaxed')} />
      </LabelRow>
      <LabelRow label="Project Categories of Interest" hint="Categories of projects you typically post.">
        <div className="flex flex-wrap gap-2">
          {CLIENT_CATEGORIES.map(c => {
            const on = form.preferred_categories.includes(c)
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => toggleCat(c)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                  on ? 'border-brand bg-brand-pale text-brand' : 'border-line text-muted hover:bg-page'
                )}
              >
                {c}
              </button>
            )
          })}
        </div>
      </LabelRow>
    </SectionCard>
  )
}

// ── Section B: Account Security ───────────────────────────────────────────────

function SecuritySection() {
  const toast  = useToast()
  const [pw,   setPw]   = useState({ cur: '', next: '', confirm: '' })
  const [show,  setShow] = useState({ cur: false, next: false, confirm: false })
  const [err,   setErr]  = useState({})
  const [busy,  setBusy] = useState(false)

  const set  = k => e => setPw(p => ({ ...p, [k]: e.target.value }))
  const flip = k => () => setShow(s => ({ ...s, [k]: !s[k] }))

  const save = async e => {
    e.preventDefault()
    const x = {}
    if (!pw.cur)                              x.cur     = 'Enter your current password.'
    const issue = passwordIssues(pw.next);    if (issue) x.next = issue
    if (pw.confirm !== pw.next)              x.confirm = 'Passwords do not match.'
    setErr(x)
    if (Object.keys(x).length) return

    setBusy(true)
    try {
      await updatePassword(pw.next)
      toast('Password updated successfully.')
      setPw({ cur: '', next: '', confirm: '' })
      setErr({})
    } catch (err) {
      toast(err?.message ?? 'Failed to update password.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const PasswordField = ({ k, label, placeholder }) => (
    <LabelRow label={label}>
      <div className="relative">
        <input
          type={show[k] ? 'text' : 'password'}
          value={pw[k]}
          onChange={set(k)}
          placeholder={placeholder}
          className={cn(inputCls(err[k]), 'pr-10')}
          autoComplete={k === 'cur' ? 'current-password' : 'new-password'}
        />
        <button type="button" onClick={flip(k)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
          aria-label={show[k] ? 'Hide' : 'Show'}>
          {show[k] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <FieldError msg={err[k]} />
    </LabelRow>
  )

  return (
    <SectionCard title="Account Security">
      <form onSubmit={save} noValidate className="space-y-4">
        <PasswordField k="cur"     label="Current Password"      placeholder="Your current password" />
        <PasswordField k="next"    label="New Password"           placeholder="At least 8 characters with a letter and number" />
        <PasswordField k="confirm" label="Confirm New Password"   placeholder="Repeat the new password" />

        <div className="rounded-lg border border-line bg-page px-3 py-2 text-xs text-muted">
          <p className="font-semibold text-navy mb-0.5">Password requirements</p>
          At least 8 characters · Include at least one letter and one number.
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" type="button" onClick={() => { setPw({ cur: '', next: '', confirm: '' }); setErr({}) }}>
            Cancel
          </Button>
          <Button size="sm" type="submit" loading={busy}>Update Password</Button>
        </div>
      </form>

      {/* Login security info */}
      <div className="mt-5 rounded-xl border border-line bg-page p-4">
        <div className="flex items-center gap-2 mb-2">
          <Shield className="h-4 w-4 text-brand" />
          <p className="text-sm font-bold text-navy">Login Security</p>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Your account is secured via Supabase Auth with email and password.
          Two-factor authentication (2FA) is not currently available but is
          planned as a future platform enhancement.
        </p>
      </div>
    </SectionCard>
  )
}

// ── Section C: Notifications ──────────────────────────────────────────────────

const DEFAULT_NOTIFS = {
  proposals:    true,
  messages:     true,
  submissions:  true,
  reviews:      true,
  payments:     true,
  platform:     true,
}

function NotificationsSection() {
  const toast  = useToast()
  const [prefs, setPrefs] = useState(DEFAULT_NOTIFS)
  const [saved, setSaved] = useState(DEFAULT_NOTIFS)
  const [dirty, setDirty] = useState(false)

  const toggle = k => () => {
    setPrefs(p => { const n = { ...p, [k]: !p[k] }; setDirty(true); return n })
  }

  const save = () => {
    setSaved({ ...prefs })
    setDirty(false)
    toast('Notification preferences saved.')
  }

  const cancel = () => { setPrefs({ ...saved }); setDirty(false) }

  const rows = [
    { k: 'proposals',   label: 'New Proposals',       hint: 'When a freelancer submits a proposal on your project.' },
    { k: 'messages',    label: 'New Messages',         hint: 'When a freelancer sends you a project message.' },
    { k: 'submissions', label: 'Work Submissions',     hint: 'When a freelancer submits work for your review.' },
    { k: 'reviews',     label: 'Review Confirmations', hint: 'Confirmation when a review submission is processed.' },
    { k: 'payments',    label: 'Payment Updates',      hint: 'Transaction and payment status updates.' },
    { k: 'platform',    label: 'Platform Announcements', hint: 'Important platform updates and news.' },
  ]

  return (
    <SectionCard title="Notification Preferences"
      footer={dirty && (
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={cancel}>Cancel</Button>
          <Button size="sm" onClick={save}>Save Preferences</Button>
        </div>
      )}>
      <div className="rounded-lg border border-dashed border-brand/20 bg-brand-pale/40 px-3 py-2 text-xs text-muted mb-2">
        <Sparkles className="inline h-3.5 w-3.5 text-brand mr-1" />
        These preferences are saved locally for this session. Backend notification-preference storage is a future enhancement.
      </div>
      <div className="divide-y divide-line">
        {rows.map(r => (
          <Toggle key={r.k} checked={prefs[r.k]} onChange={toggle(r.k)} label={r.label} hint={r.hint} />
        ))}
      </div>
    </SectionCard>
  )
}

// ── Section D: Account Management ────────────────────────────────────────────

function AccountSection() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <SectionCard title="Account Management">
      {/* Account info */}
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ['Account Status',  'Active'],
          ['Account Role',    'Client'],
          ['Email',           user?.email ?? '—'],
          ['Member Since',    user?.created_at ? new Date(user.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-page px-4 py-3">
            <p className="text-xs font-semibold text-muted">{k}</p>
            <p className="mt-0.5 text-sm font-bold text-navy">{v}</p>
          </div>
        ))}
      </div>

      {/* Sign out */}
      <div className="mt-2 rounded-xl border border-line bg-page p-4">
        <p className="text-sm font-bold text-navy mb-1">Sign Out</p>
        <p className="text-xs text-muted mb-3">You will be redirected to the home page and your session will be cleared.</p>
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          Sign Out of CUI Freelance
        </Button>
      </div>

      {/* Account deletion note */}
      <div className="rounded-xl border border-dashed border-red-200 bg-red-50 p-4">
        <p className="text-sm font-bold text-bad mb-1">Delete Account</p>
        <p className="text-xs text-muted">
          Account deletion is not available through the client settings at this time.
          Please contact platform support if you need to close your account.
        </p>
      </div>
    </SectionCard>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ClientSettings() {
  const [active, setActive] = useState('personal')

  return (
    <div className="animate-rise space-y-0 lg:grid lg:grid-cols-[220px_1fr] lg:gap-6 lg:space-y-0">

      {/* Sidebar nav */}
      <aside>
        <nav className="sticky top-20 space-y-1 rounded-xl border border-line bg-white p-2 shadow-card">
          {SECTIONS.map(s => {
            const Icon = s.icon
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-left transition-colors',
                  active === s.id
                    ? 'bg-brand text-white'
                    : 'text-navy hover:bg-brand-pale hover:text-brand',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {s.label}
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Content */}
      <div className="mt-6 lg:mt-0">
        <h1 className="mb-5 text-2xl font-extrabold tracking-tight text-navy">Account Settings</h1>
        {active === 'personal'  && <PersonalSection />}
        {active === 'security'  && <SecuritySection />}
        {active === 'notifs'    && <NotificationsSection />}
        {active === 'account'   && <AccountSection />}
      </div>
    </div>
  )
}
