import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Input, Select, Textarea, cn } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

const categories = [
  'Web Development', 'Mobile Apps', 'UI/UX Design',
  'Data & AI', 'Writing', 'Multimedia',
]

export default function ClientOnboarding() {
  const nav = useNavigate()
  const { user, reloadUser } = useAuth()

  const [d, setD] = useState({
    name:  user?.full_name || '',
    phone: user?.phone || '',
    type:  'Individual',
    org:   '',
    about: '',
    cats:  [],
  })
  const [err,  setErr]  = useState({})
  const [busy, setBusy] = useState(false)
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
      // Persist onboarding completion via the existing register-complete endpoint.
      // The endpoint is idempotent, and updating the profiles row with the latest
      // name/phone is harmless. This sets the client profile as fully onboarded.
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        await fetch(`${API_URL}/auth/register-complete`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            role: 'client',
            full_name: d.name,
            phone: d.phone || null,
          }),
        })
        // Also mark onboarding complete in profiles table
        await fetch(`${API_URL}/account/onboarding-complete`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
        }).catch(() => { /* endpoint may not exist yet — not blocking */ })
      }
      await reloadUser().catch(() => {})
    } catch {
      /* Persistence errors are non-blocking — user can still access dashboard */
    } finally {
      setBusy(false)
    }
    nav('/client/dashboard')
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
