import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle, Bell, CheckCircle2, ChevronRight, Download,
  Eye, EyeOff, Globe, Lock, Shield, Sparkles, Trash2,
  UserCog, UserX,
} from 'lucide-react'
import {
  Badge, Button, Card, ConfirmDialog, cn, useToast,
} from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { passwordIssues } from '../../utils/validate'
import { updatePassword as supabaseUpdatePassword } from '../../services/authService'
import { put } from '../../services/api'

// ─── constants ─────────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: 'personal',  label: 'Personal Information', icon: UserCog },
  { id: 'security',  label: 'Account Security',      icon: Shield },
  { id: 'notifs',    label: 'Notifications',          icon: Bell },
  { id: 'privacy',   label: 'Privacy',                icon: Globe },
  { id: 'account',   label: 'Account Management',     icon: Lock },
]

// ─── small reusable pieces ─────────────────────────────────────────────────────

const LabelRow = ({ label, hint, children }) => (
  <div className="space-y-1.5">
    <label className="block text-sm font-semibold text-navy">{label}</label>
    {children}
    {hint && <p className="text-xs text-muted">{hint}</p>}
  </div>
)

const inputCls = (err) => cn(
  'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20',
  err ? 'border-bad focus:border-bad' : 'border-line focus:border-brand'
)

function FieldError({ msg }) {
  return msg ? (
    <p className="flex items-center gap-1 text-xs text-bad"><AlertCircle className="h-3.5 w-3.5" />{msg}</p>
  ) : null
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
          checked ? 'bg-brand' : 'bg-slate-200'
        )}
      >
        <span className={cn(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-4' : 'translate-x-0.5'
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

// ─── PERSONAL INFORMATION ──────────────────────────────────────────────────────

function PersonalSection({ user, toast }) {
  const initials = {
    full_name: user?.full_name || 'Amna Shakeel',
    email:     user?.email    || 'fa23-bse-117@cuivehari.edu.pk',
    phone:     user?.phone    || '+92 317 0625132',
    country:   'Pakistan',
    city:      user?.city     || 'Lahore',
    headline:  user?.headline || 'Full-stack Developer · React & Python',
  }

  const [form, setForm]     = useState({ ...initials })
  const [saved, setSaved]   = useState({ ...initials })
  const [err,   setErr]     = useState({})
  const [dirty, setDirty]   = useState(false)

  const set = k => e => { setForm(f => ({ ...f, [k]: e.target.value })); setDirty(true); setErr(x => ({ ...x, [k]: '' })) }

  const validate = () => {
    const x = {}
    if (!form.full_name.trim()) x.full_name = 'Full name is required.'
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) x.email = 'Enter a valid email address.'
    return x
  }

  const save = e => {
    e.preventDefault()
    const x = validate(); setErr(x)
    if (Object.keys(x).length) return
    setSaved({ ...form })
    setDirty(false)
    toast('Personal information saved (demo).')
    put('/account/settings', {}).catch(() => {})
  }

  const cancel = () => { setForm({ ...saved }); setDirty(false); setErr({}) }

  const fields = [
    { key: 'full_name', label: 'Full Name',            type: 'text',  required: true,  readOnly: false },
    { key: 'email',     label: 'Email Address',        type: 'email', required: true,  readOnly: true,  hint: 'Email changes require re-verification via Supabase Auth.' },
    { key: 'phone',     label: 'Phone Number',         type: 'tel',   required: false, readOnly: false },
    { key: 'country',   label: 'Country',              type: 'text',  required: false, readOnly: false },
    { key: 'city',      label: 'City',                 type: 'text',  required: false, readOnly: false },
    { key: 'headline',  label: 'Professional Headline',type: 'text',  required: false, readOnly: false, hint: 'e.g. Full-stack Developer · React & Python' },
  ]

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      <SectionCard title="Personal Information"
        footer={
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={!dirty}>Save Changes</Button>
            {dirty && <Button type="button" variant="outline" onClick={cancel}>Cancel</Button>}
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(f => (
            <LabelRow key={f.key} label={<>{f.label}{f.required && <span className="text-bad"> *</span>}</>} hint={f.hint}>
              <input
                type={f.type}
                value={form[f.key]}
                onChange={set(f.key)}
                readOnly={f.readOnly}
                className={cn(inputCls(err[f.key]), f.readOnly && 'cursor-not-allowed opacity-70 bg-page')}
              />
              <FieldError msg={err[f.key]} />
            </LabelRow>
          ))}
        </div>
      </SectionCard>
    </form>
  )
}

// ─── ACCOUNT SECURITY ──────────────────────────────────────────────────────────

function SecuritySection({ toast }) {
  const [pw,     setPw]     = useState({ cur: '', next: '', confirm: '' })
  const [show,   setShow]   = useState({ cur: false, next: false, confirm: false })
  const [err,    setErr]    = useState({})
  const [busy,   setBusy]   = useState(false)
  const [twoFa,  setTwoFa]  = useState(false)

  const toggleShow = k => setShow(s => ({ ...s, [k]: !s[k] }))
  const set = k => e => { setPw(p => ({ ...p, [k]: e.target.value })); setErr(x => ({ ...x, [k]: '' })) }

  const validate = () => {
    const x = {}
    if (!pw.cur)       x.cur     = 'Enter your current password.'
    const issue = passwordIssues(pw.next); if (issue) x.next = issue
    if (pw.confirm !== pw.next) x.confirm = 'Passwords do not match.'
    return x
  }

  const changePw = async e => {
    e.preventDefault()
    const x = validate(); setErr(x)
    if (Object.keys(x).length) return
    setBusy(true)
    try {
      await supabaseUpdatePassword(pw.next)
      toast('Password updated successfully.')
      setPw({ cur: '', next: '', confirm: '' })
    } catch (err) {
      toast(err.message || 'Failed to update password.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const PwField = ({ label, field, hint }) => (
    <LabelRow label={label} hint={hint}>
      <div className="relative">
        <input
          type={show[field] ? 'text' : 'password'}
          value={pw[field]}
          onChange={set(field)}
          className={cn(inputCls(err[field]), 'pr-10')}
          autoComplete="off"
        />
        <button type="button" onClick={() => toggleShow(field)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy">
          {show[field] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <FieldError msg={err[field]} />
    </LabelRow>
  )

  return (
    <div className="space-y-5">
      <SectionCard title="Change Password"
        footer={<Button type="submit" form="pw-form" loading={busy}>Update Password</Button>}
      >
        <form id="pw-form" onSubmit={changePw} noValidate className="space-y-4">
          <PwField label={<>Current Password <span className="text-bad">*</span></>} field="cur" hint="Enter your current password to confirm the change." />
          <PwField label={<>New Password <span className="text-bad">*</span></>}     field="next" hint="At least 8 characters with a letter and a number." />
          <PwField label={<>Confirm New Password <span className="text-bad">*</span></>} field="confirm" />
        </form>
      </SectionCard>

      <SectionCard title="Login Security">
        <div className="rounded-xl border border-line bg-page p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-ok">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-navy">Account Security</p>
              <p className="text-xs text-muted">Your account is secured with email + password authentication.</p>
            </div>
          </div>
        </div>

        <Toggle
          checked={twoFa}
          onChange={() => { setTwoFa(v => !v); toast(twoFa ? '2FA disabled (demo).' : '2FA enabled (demo) — no real 2FA is active.', 'info') }}
          label="Two-Factor Authentication"
          hint="Demo toggle — real 2FA requires backend integration. Currently has no security effect."
        />
        {twoFa && (
          <div className="rounded-lg border border-dashed border-warn/60 bg-amber-50 px-3 py-2 text-xs text-amber-700">
            Demo mode — 2FA is not actually active. This toggle demonstrates the UI only.
          </div>
        )}
      </SectionCard>
    </div>
  )
}

// ─── NOTIFICATIONS ─────────────────────────────────────────────────────────────

function NotificationsSection({ toast }) {
  const defaults = {
    email_notifs: true, messages: true, proposals: true,
    projects: true, payments: true, deadlines: true, announcements: false,
  }
  const [prefs, setPrefs]   = useState({ ...defaults })
  const [saved, setSaved]   = useState({ ...defaults })
  const [dirty, setDirty]   = useState(false)

  const toggle = k => { setPrefs(p => ({ ...p, [k]: !p[k] })); setDirty(true) }
  const save   = () => { setSaved({ ...prefs }); setDirty(false); put('/account/settings', {}).catch(() => {}); toast('Notification preferences saved (demo).') }
  const cancel = () => { setPrefs({ ...saved }); setDirty(false) }

  const rows = [
    { key: 'email_notifs',  label: 'Email Notifications',   hint: 'Receive email for all enabled notification types' },
    { key: 'messages',      label: 'New Messages',           hint: 'When a client sends you a message' },
    { key: 'proposals',     label: 'Proposal Updates',       hint: 'Views, shortlists, acceptances and rejections' },
    { key: 'projects',      label: 'Project Updates',        hint: 'Milestones, revisions, completions' },
    { key: 'payments',      label: 'Payment Updates',        hint: 'Escrow approvals and payment releases' },
    { key: 'deadlines',     label: 'Deadline Reminders',     hint: 'Upcoming project milestone deadlines' },
    { key: 'announcements', label: 'Platform Announcements', hint: 'Platform news and feature releases' },
  ]

  return (
    <SectionCard title="Notification Preferences"
      footer={
        <div className="flex items-center gap-2">
          <Button disabled={!dirty} onClick={save}>Save Preferences</Button>
          {dirty && <Button variant="outline" onClick={cancel}>Cancel</Button>}
        </div>
      }
    >
      <div className="rounded-lg border border-dashed border-warn/60 bg-amber-50 px-3 py-2 text-xs text-amber-700 mb-2">
        Demo preferences — these toggles do not control real email or push notifications yet.
      </div>
      <div className="divide-y divide-line">
        {rows.map(r => (
          <Toggle key={r.key} checked={prefs[r.key]} onChange={() => toggle(r.key)} label={r.label} hint={r.hint} />
        ))}
      </div>
    </SectionCard>
  )
}

// ─── PRIVACY ───────────────────────────────────────────────────────────────────

function PrivacySection({ toast }) {
  const defaults = {
    visibility: 'public', show_portfolio: true, show_contact: false, allow_recs: true,
  }
  const [prefs, setPrefs]   = useState({ ...defaults })
  const [saved, setSaved]   = useState({ ...defaults })
  const [dirty, setDirty]   = useState(false)

  const set  = (k, v) => { setPrefs(p => ({ ...p, [k]: v })); setDirty(true) }
  const save = () => { setSaved({ ...prefs }); setDirty(false); put('/account/settings', {}).catch(() => {}); toast('Privacy settings saved (demo).') }
  const cancel = () => { setPrefs({ ...saved }); setDirty(false) }

  const visOpts = [
    { value: 'public',  label: 'Public',   desc: 'Visible to all CUI community members and clients' },
    { value: 'clients', label: 'Clients',  desc: 'Visible only to clients you have applied to' },
    { value: 'private', label: 'Private',  desc: 'Hidden from all users except yourself' },
  ]

  return (
    <div className="space-y-5">
      <SectionCard title="Profile Visibility"
        footer={
          <div className="flex items-center gap-2">
            <Button disabled={!dirty} onClick={save}>Save Settings</Button>
            {dirty && <Button variant="outline" onClick={cancel}>Cancel</Button>}
          </div>
        }
      >
        <div className="space-y-2">
          {visOpts.map(o => (
            <label key={o.value} className={cn(
              'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
              prefs.visibility === o.value ? 'border-brand bg-brand-pale' : 'border-line hover:bg-page'
            )}>
              <input type="radio" name="visibility" value={o.value} checked={prefs.visibility === o.value}
                onChange={() => set('visibility', o.value)} className="mt-0.5 h-4 w-4 text-brand" />
              <div>
                <p className="text-sm font-semibold text-navy">{o.label}</p>
                <p className="text-xs text-muted">{o.desc}</p>
              </div>
            </label>
          ))}
        </div>

        <div className="divide-y divide-line">
          <Toggle
            checked={prefs.show_portfolio}
            onChange={() => set('show_portfolio', !prefs.show_portfolio)}
            label="Show Portfolio to Clients"
            hint="Clients can browse your portfolio projects on your public profile"
          />
          <Toggle
            checked={prefs.show_contact}
            onChange={() => set('show_contact', !prefs.show_contact)}
            label="Show Contact Information"
            hint="Display your phone number and social links on your public profile"
          />
          <Toggle
            checked={prefs.allow_recs}
            onChange={() => set('allow_recs', !prefs.allow_recs)}
            label="Allow AI Project Recommendations"
            hint="Let the platform use your skills and preferences to suggest relevant projects"
          />
        </div>

        <div className="rounded-lg border border-dashed border-line bg-page px-3 py-2 text-xs text-muted">
          Demo settings — privacy controls will take effect after backend integration.
        </div>
      </SectionCard>
    </div>
  )
}

// ─── ACCOUNT MANAGEMENT ────────────────────────────────────────────────────────

function AccountSection({ user, toast, signOut, nav }) {
  const [confirmAction, setConfirmAction] = useState(null)  // 'deactivate' | 'delete' | 'logout'

  const downloadData = () => {
    const payload = {
      export_date: new Date().toISOString(),
      note: 'Demo export — this is sample profile data only.',
      profile: {
        full_name:  user?.full_name || 'Amna Shakeel',
        email:      user?.email    || 'fa23-bse-117@cuivehari.edu.pk',
        role:       user?.role     || 'freelancer',
        city:       user?.city     || 'Lahore',
        headline:   user?.headline || 'Full-stack Developer · React & Python',
      },
      preferences: {
        notifications: { proposals: true, messages: true, projects: true },
        privacy: { visibility: 'public', show_portfolio: true },
      },
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = 'cui-freelance-data-export.json'; a.click()
    URL.revokeObjectURL(url)
    toast('Data exported successfully (demo).')
  }

  const handleConfirm = async () => {
    if (confirmAction === 'logout') {
      await signOut(); nav('/login')
    } else {
      toast(`Account ${confirmAction === 'deactivate' ? 'deactivation' : 'deletion'} simulated (demo — no real action taken).`, 'info')
      setConfirmAction(null)
    }
  }

  const confirmTexts = {
    deactivate: { title: 'Deactivate Account?', text: 'This is a demo — your account will not actually be deactivated. No data will be changed.', label: 'Deactivate (Demo)' },
    delete:     { title: 'Delete Account?',      text: 'This is a demo — your account will not actually be deleted. This action is irreversible in production.', label: 'Delete (Demo)' },
    logout:     { title: 'Log out?',             text: 'You will be returned to the login page.',  label: 'Log out' },
  }

  const statusRows = [
    ['Account Status',  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-ok"><CheckCircle2 className="h-3 w-3" />Active</span>],
    ['Plan',            <Badge tone="blue">Free</Badge>],
    ['Email',           user?.email || 'fa23-bse-117@cuivehari.edu.pk'],
    ['Member Since',    'November 2026 (demo)'],
    ['Last Login',      new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })],
  ]

  return (
    <div className="space-y-5">
      <SectionCard title="Account Overview">
        <dl className="divide-y divide-line">
          {statusRows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between py-3">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="text-sm font-semibold text-navy">{v}</dd>
            </div>
          ))}
        </dl>
      </SectionCard>

      <SectionCard title="Data & Export">
        <p className="text-sm text-muted">Download a copy of your profile and preferences data.</p>
        <Button variant="outline" onClick={downloadData}>
          <Download className="h-4 w-4" /> Download My Data
        </Button>
        <p className="text-xs text-muted">The download includes your demo profile information as a JSON file.</p>
      </SectionCard>

      <SectionCard title="Danger Zone">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4 rounded-xl border border-warn/30 bg-amber-50 p-4">
            <div>
              <p className="text-sm font-bold text-navy">Deactivate Account</p>
              <p className="mt-0.5 text-xs text-muted">Temporarily hide your profile and pause all activity. You can reactivate at any time.</p>
            </div>
            <Button variant="outline" size="sm" className="shrink-0 border-warn text-warn hover:bg-amber-100"
              onClick={() => setConfirmAction('deactivate')}>
              <UserX className="h-3.5 w-3.5" /> Deactivate
            </Button>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-xl border border-bad/30 bg-red-50 p-4">
            <div>
              <p className="text-sm font-bold text-navy">Delete Account</p>
              <p className="mt-0.5 text-xs text-muted">Permanently remove your account and all associated data. This action cannot be undone.</p>
            </div>
            <Button variant="danger" size="sm" className="shrink-0"
              onClick={() => setConfirmAction('delete')}>
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </Button>
          </div>

          <div className="rounded-lg border border-dashed border-line bg-page px-3 py-2 text-xs text-muted">
            Demo mode — deactivation and deletion are simulated only. No real account changes will occur.
          </div>
        </div>
      </SectionCard>

      <div>
        <Button variant="danger" onClick={() => setConfirmAction('logout')}>Log out</Button>
      </div>

      <ConfirmDialog
        open={!!confirmAction}
        danger={confirmAction !== 'logout'}
        title={confirmTexts[confirmAction]?.title}
        text={confirmTexts[confirmAction]?.text}
        confirmLabel={confirmTexts[confirmAction]?.label}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
      />
    </div>
  )
}

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────────

export default function Settings() {
  const [activeSection, setActiveSection] = useState('personal')
  const toast  = useToast()
  const nav    = useNavigate()
  const { user, signOut } = useAuth()

  const active = SECTIONS.find(s => s.id === activeSection)

  return (
    <div className="animate-rise">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-navy">Account Settings</h1>
        <p className="mt-1 text-sm text-muted">Manage your account information, security, and preferences.</p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">

        {/* ── Left: settings navigation ── */}
        <aside className="shrink-0 lg:w-56">
          <nav className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
            {SECTIONS.map((s, i) => {
              const Icon = s.icon
              const isActive = s.id === activeSection
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={cn(
                    'flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold transition-colors',
                    i > 0 && 'border-t border-line',
                    isActive
                      ? 'bg-brand-pale text-brand'
                      : 'text-muted hover:bg-page hover:text-navy'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{s.label}</span>
                  <ChevronRight className={cn('h-3.5 w-3.5 transition-opacity', isActive ? 'opacity-100' : 'opacity-0')} />
                </button>
              )
            })}
          </nav>

          {/* Premium card */}
          <div className="mt-4 rounded-xl border border-brand/20 bg-brand-pale p-4 text-center">
            <Sparkles className="mx-auto mb-2 h-5 w-5 text-brand" />
            <p className="text-xs font-bold text-navy">Free Plan</p>
            <p className="mt-0.5 text-[11px] text-muted">Premium AI tools coming soon</p>
            <Button size="sm" disabled className="mt-2 w-full text-[11px]">Upgrade</Button>
          </div>
        </aside>

        {/* ── Right: active section ── */}
        <div className="min-w-0 flex-1">
          {activeSection === 'personal'  && <PersonalSection user={user} toast={toast} />}
          {activeSection === 'security'  && <SecuritySection toast={toast} />}
          {activeSection === 'notifs'    && <NotificationsSection toast={toast} />}
          {activeSection === 'privacy'   && <PrivacySection toast={toast} />}
          {activeSection === 'account'   && <AccountSection user={user} toast={toast} signOut={signOut} nav={nav} />}
        </div>
      </div>
    </div>
  )
}
