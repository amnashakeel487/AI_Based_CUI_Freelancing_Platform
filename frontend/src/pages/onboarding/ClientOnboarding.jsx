import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, Select, Textarea, cn, useToast } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { completeRegistration } from '../../services/authService'
import { clearApiCache } from '../../services/api'

const REG_DRAFT_KEY = 'cui_client_reg_draft'
const ONBOARDING_DRAFT_KEY = 'cui_client_onboarding_draft'

const categories = [
  'Web Development', 'Mobile Apps', 'UI/UX Design',
  'Data & AI', 'Writing', 'Multimedia',
]

function readJsonStorage(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

export default function ClientOnboarding() {
  const nav = useNavigate()
  const toast = useToast()
  const { user, session, reloadUser } = useAuth()

  const [d, setD] = useState(() => {
    const onboardingDraft = readJsonStorage(ONBOARDING_DRAFT_KEY)
    const regDraft = readJsonStorage(REG_DRAFT_KEY)
    const meta = session?.user?.user_metadata || {}
    return {
      name:  onboardingDraft?.name  ?? user?.full_name ?? regDraft?.full_name ?? meta.full_name ?? '',
      phone: onboardingDraft?.phone ?? user?.phone     ?? regDraft?.phone     ?? meta.phone     ?? '',
      type:  onboardingDraft?.type  ?? user?.client_type ?? regDraft?.client_type ?? meta.client_type ?? 'Individual',
      org:   onboardingDraft?.org   ?? user?.organization_name ?? regDraft?.organization_name ?? meta.organization_name ?? '',
      about: onboardingDraft?.about ?? user?.bio ?? '',
      cats:  Array.isArray(onboardingDraft?.cats)
        ? onboardingDraft.cats
        : (Array.isArray(user?.preferred_categories) ? user.preferred_categories : []),
    }
  })
  const [err,  setErr]  = useState({})
  const [busy, setBusy] = useState(false)

  // Hydrate any missing fields once user/session finishes loading
  useEffect(() => {
    const regDraft = readJsonStorage(REG_DRAFT_KEY)
    const meta = session?.user?.user_metadata || {}
    setD((prev) => ({
      ...prev,
      name:  prev.name  || user?.full_name || regDraft?.full_name || meta.full_name || '',
      phone: prev.phone || user?.phone     || regDraft?.phone     || meta.phone     || '',
      type:  prev.type  || user?.client_type || regDraft?.client_type || meta.client_type || 'Individual',
      org:   prev.org   || user?.organization_name || regDraft?.organization_name || meta.organization_name || '',
      about: prev.about || user?.bio || '',
      cats:  prev.cats.length ? prev.cats : (Array.isArray(user?.preferred_categories) ? user.preferred_categories : []),
    }))
  }, [user, session])

  // Persist draft across page refreshes
  useEffect(() => {
    try {
      sessionStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(d))
    } catch { /* ignore storage errors */ }
  }, [d])

  const set = (k) => (e) => setD((prev) => ({ ...prev, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const x = {}
    if (!d.name.trim()) x.name = 'Enter your name.'
    if (d.type === 'Organization' && !d.org.trim()) x.org = 'Enter the organization name.'
    setErr(x)
    if (Object.keys(x).length) return

    setBusy(true)
    try {
      await completeRegistration({
        role: 'client',
        full_name: d.name.trim(),
        phone: d.phone.trim() || null,
        client_type: d.type,
        organization_name: d.org.trim() || null,
        bio: d.about.trim() || null,
        preferred_categories: d.cats,
      })
      clearApiCache()
      try {
        sessionStorage.removeItem(REG_DRAFT_KEY)
        sessionStorage.removeItem(ONBOARDING_DRAFT_KEY)
      } catch { /* ignore */ }
      await reloadUser().catch(() => {})
      toast('Client profile saved!')
      nav('/client/dashboard')
    } catch (error) {
      toast(error.message || 'Could not save client profile.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="text-2xl font-extrabold text-navy">Set up your client profile</h1>
      <p className="mt-1 text-sm text-muted">
        Tell freelancers who you are. This takes about a minute.
      </p>

      <Card className="mt-5 space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Display name" required value={d.name} onChange={set('name')} error={err.name}
            placeholder="Your name or company name" />
          <Input label="Contact phone" value={d.phone} onChange={set('phone')}
            placeholder="+92 300 0000000" />
        </div>

        <Select
          label="Client type"
          value={d.type}
          onChange={set('type')}
          options={['Individual', 'Student project team', 'Organization']}
        />

        {d.type === 'Organization' && (
          <Input label="Organization name" required value={d.org} onChange={set('org')} error={err.org} />
        )}

        <Textarea
          label="Short description"
          rows={3}
          value={d.about}
          onChange={set('about')}
          hint="What do you usually need help with? (optional)"
        />

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-navy">
            Project categories of interest
            <span className="ml-1 font-normal text-muted">(optional)</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => {
              const on = d.cats.includes(c)
              return (
                <button
                  type="button"
                  key={c}
                  aria-pressed={on}
                  onClick={() => setD((prev) => ({
                    ...prev,
                    cats: on ? prev.cats.filter((x) => x !== c) : [...prev.cats, c],
                  }))}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                    on ? 'border-brand bg-brand-pale text-brand' : 'border-line hover:bg-page'
                  )}
                >
                  {c}
                </button>
              )
            })}
          </div>
        </fieldset>
      </Card>

      <div className="mt-5 flex justify-end">
        <Button type="submit" loading={busy}>Finish setup</Button>
      </div>
    </form>
  )
}
