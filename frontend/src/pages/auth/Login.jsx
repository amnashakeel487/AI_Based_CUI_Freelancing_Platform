import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, UserCircle, Briefcase } from 'lucide-react'
import { Button, Checkbox, Field, cn } from '../../components/ui'
import { isEmail } from '../../utils/validate'
import { supabase } from '../../lib/supabase'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

function routeAfterLogin(profile, nav, from) {
  const role       = profile?.role
  const approval   = profile?.approval_status
  const onboarded  = profile?.onboarding_complete

  if (!role) {
    // Profile not available — go to onboarding as safest default
    nav('/onboarding/freelancer', { replace: true })
    return
  }
  if (role === 'client')  { nav(from || '/client/dashboard',       { replace: true }); return }
  if (role === 'admin')   { nav('/admin/dashboard',                 { replace: true }); return }

  // freelancer
  if (approval === 'pending' || approval === 'rejected') {
    nav('/pending-approval', { replace: true })
  } else if (!onboarded) {
    nav('/onboarding/freelancer', { replace: true })
  } else {
    nav(from || '/freelancer/dashboard', { replace: true })
  }
}

export default function Login() {
  const nav      = useNavigate()
  const location = useLocation()
  const [v, setV]       = useState({ email: '', password: '', remember: false, role: 'freelancer' })
  const [err, setErr]   = useState({})
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const errors = {}
    if (!v.role)             errors.role     = 'Please select your role.'
    if (!isEmail(v.email))   errors.email    = 'Enter a valid email address.'
    if (!v.password)         errors.password = 'Enter your password.'
    setErr(errors)
    if (Object.keys(errors).length) return

    setBusy(true)
    setErr({})

    try {
      // 1. Sign in with Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email: v.email,
        password: v.password,
      })

      if (error) {
        setErr({ general: error.message || 'Invalid email or password.' })
        setBusy(false)
        return
      }

      const token = data.session?.access_token
      if (!token) {
        setErr({ general: 'Login failed — no session returned.' })
        setBusy(false)
        return
      }

      // 2. Load profile from backend (8s timeout)
      let profile = null
      try {
        const controller = new AbortController()
        const tid = setTimeout(() => controller.abort(), 8000)
        const resp = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        clearTimeout(tid)
        if (resp.ok) profile = await resp.json()
      } catch {
        // Backend unreachable — route by Supabase metadata
        const meta = data.session?.user?.user_metadata
        profile = meta ? { role: meta.role } : null
      }

      // 3. Validate role matches
      if (profile && profile.role !== v.role) {
        // Role mismatch - sign out and show error
        await supabase.auth.signOut()
        const selectedRoleName = v.role === 'freelancer' ? 'Freelancer' : 'Client'
        const actualRoleName = profile.role === 'freelancer' ? 'Freelancer' : 'Client'
        setErr({ 
          general: `This account is registered as ${actualRoleName}. You selected ${selectedRoleName}. Please select the correct role to log in.` 
        })
        setBusy(false)
        return
      }

      // 4. Route
      routeAfterLogin(profile, nav, location.state?.from?.pathname)

    } catch (err) {
      setErr({ general: err.message || 'Login failed. Please try again.' })
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Log in</h1>
        <p className="mt-1 text-sm text-muted">Welcome back to CUI Freelance.</p>
      </div>
      {err.general && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-bad">
          {err.general}
        </div>
      )}
      {/* Role Selection */}
      <Field label="I am a" required htmlFor="login-role" error={err.role}>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setV({ ...v, role: 'freelancer' })}
            className={cn(
              'flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all',
              v.role === 'freelancer'
                ? 'border-brand bg-brand-pale/50 shadow-sm'
                : 'border-line hover:border-brand/50 hover:bg-brand-pale/20'
            )}
          >
            <UserCircle className={cn('h-8 w-8', v.role === 'freelancer' ? 'text-brand' : 'text-muted')} />
            <span className={cn('text-sm font-semibold', v.role === 'freelancer' ? 'text-brand' : 'text-navy')}>
              Freelancer
            </span>
          </button>
          <button
            type="button"
            onClick={() => setV({ ...v, role: 'client' })}
            className={cn(
              'flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all',
              v.role === 'client'
                ? 'border-brand bg-brand-pale/50 shadow-sm'
                : 'border-line hover:border-brand/50 hover:bg-brand-pale/20'
            )}
          >
            <Briefcase className={cn('h-8 w-8', v.role === 'client' ? 'text-brand' : 'text-muted')} />
            <span className={cn('text-sm font-semibold', v.role === 'client' ? 'text-brand' : 'text-navy')}>
              Client
            </span>
          </button>
        </div>
      </Field>
      {/* Email */}
      <Field label="Email" required htmlFor="login-email" error={err.email}>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          value={v.email}
          onChange={set('email')}
          aria-invalid={!!err.email}
          className={cn(
            'h-10 w-full rounded-lg border bg-white px-3 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20',
            err.email ? 'border-bad' : 'border-line focus:border-brand'
          )}
        />
      </Field>
      {/* Password with show/hide toggle */}
      <Field label="Password" required htmlFor="login-password" error={err.password}>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPw ? 'text' : 'password'}
            autoComplete="current-password"
            value={v.password}
            onChange={set('password')}
            aria-invalid={!!err.password}
            className={cn(
              'h-10 w-full rounded-lg border bg-white px-3 pr-10 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20',
              err.password ? 'border-bad' : 'border-line focus:border-brand'
            )}
          />
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            aria-label={showPw ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy"
          >
            {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>
      <div className="flex items-center justify-between">
        <Checkbox label="Remember me" checked={v.remember} onChange={set('remember')} />
        <Link to="/forgot-password" className="text-sm font-semibold text-brand hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={busy}>Log in</Button>
      <p className="text-center text-sm text-muted">
        New here?{' '}
        <Link to="/role" className="font-semibold text-brand hover:underline">Create an account</Link>
      </p>
    </form>
  )
}
