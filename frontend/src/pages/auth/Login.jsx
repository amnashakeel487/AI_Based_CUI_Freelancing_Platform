import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, UserCircle, Briefcase, Users, Sparkles, ShieldCheck, ArrowLeft } from 'lucide-react'
import { Button, Checkbox, Field, cn } from '../../components/ui'
import { isEmail } from '../../utils/validate'
import { supabase } from '../../lib/supabase'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

// Remember me functionality using localStorage
const REMEMBER_ME_KEY = 'cui_freelance_remember_email'

function getRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBER_ME_KEY) || ''
  } catch {
    return ''
  }
}

function saveRememberedEmail(email) {
  try {
    localStorage.setItem(REMEMBER_ME_KEY, email)
  } catch {
    // Ignore localStorage errors
  }
}

function clearRememberedEmail() {
  try {
    localStorage.removeItem(REMEMBER_ME_KEY)
  } catch {
    // Ignore localStorage errors
  }
}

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
  
  // Initialize email from remembered value
  const [v, setV]       = useState({ 
    email: '', 
    password: '', 
    remember: false, 
    role: 'freelancer' 
  })
  
  const [err, setErr]   = useState({})
  const [busy, setBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)
  
  // Load remembered email on mount
  useEffect(() => {
    const rememberedEmail = getRememberedEmail()
    if (rememberedEmail) {
      setV(prev => ({ ...prev, email: rememberedEmail, remember: true }))
    }
  }, [])
  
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

      // 4. Handle Remember Me
      if (v.remember) {
        saveRememberedEmail(v.email)
      } else {
        clearRememberedEmail()
      }

      // 5. Route
      routeAfterLogin(profile, nav, location.state?.from?.pathname)

    } catch (err) {
      setErr({ general: err.message || 'Login failed. Please try again.' })
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Left Side - Blue Panel */}
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-[#1e3a8a] to-[#1e40af] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white font-bold text-lg">
            CF
          </div>
          <span className="text-xl font-bold">CUI Freelance</span>
        </div>
        
        <div className="space-y-8">
          <div>
            <p className="text-sm font-medium text-brand-pale">✨ Built for the CUI community</p>
            <h2 className="mt-4 text-4xl font-extrabold leading-tight">
              Real projects for the<br />
              <span className="text-brand">CUI community.</span>
            </h2>
            <p className="mt-4 text-base text-slate-300">
              Connect with talented students and trusted clients from<br />
              your own university, and turn your skills into real experience.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-800/50">
                <Users className="h-6 w-6 text-brand" />
              </div>
              <div>
                <h3 className="font-bold text-white">Your own university network</h3>
                <p className="mt-1 text-sm text-slate-300">Freelancers and clients from CUI</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-800/50">
                <Sparkles className="h-6 w-6 text-brand" />
              </div>
              <div>
                <h3 className="font-bold text-white">Smart matching</h3>
                <p className="mt-1 text-sm text-slate-300">Based on skills and project needs</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-800/50">
                <ShieldCheck className="h-6 w-6 text-brand" />
              </div>
              <div>
                <h3 className="font-bold text-white">Verified members only</h3>
                <p className="mt-1 text-sm text-slate-300">COMSATS email required to join</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-400">© CUI Freelance prototype</p>
      </aside>

      {/* Right Side - Login Form */}
      <main className="flex flex-col bg-slate-50">
        <div className="px-6 py-6">
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-brand transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-md">
            <form onSubmit={submit} noValidate className="rounded-2xl bg-white p-8 shadow-xl">
              <div className="mb-6">
                <h1 className="text-3xl font-extrabold text-navy">Log in</h1>
                <p className="mt-2 text-sm text-muted">Welcome back to CUI Freelance.</p>
              </div>

              {err.general && (
                <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-bad">
                  {err.general}
                </div>
              )}

              {/* Role Selection */}
              <Field label="I am a" required htmlFor="login-role" error={err.role} className="mb-5">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setV({ ...v, role: 'freelancer' })}
                    className={cn(
                      'flex flex-col items-center gap-3 rounded-xl border-2 p-5 transition-all',
                      v.role === 'freelancer'
                        ? 'border-brand bg-brand/5 shadow-sm ring-2 ring-brand/20'
                        : 'border-slate-200 hover:border-brand/50 hover:bg-brand/5'
                    )}
                  >
                    <div className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-full',
                      v.role === 'freelancer' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-400'
                    )}>
                      <UserCircle className="h-6 w-6" />
                    </div>
                    <span className={cn(
                      'text-sm font-bold',
                      v.role === 'freelancer' ? 'text-brand' : 'text-slate-600'
                    )}>
                      Freelancer
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setV({ ...v, role: 'client' })}
                    className={cn(
                      'flex flex-col items-center gap-3 rounded-xl border-2 p-5 transition-all',
                      v.role === 'client'
                        ? 'border-brand bg-brand/5 shadow-sm ring-2 ring-brand/20'
                        : 'border-slate-200 hover:border-brand/50 hover:bg-brand/5'
                    )}
                  >
                    <div className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-full',
                      v.role === 'client' ? 'bg-brand text-white' : 'bg-slate-100 text-slate-400'
                    )}>
                      <Briefcase className="h-6 w-6" />
                    </div>
                    <span className={cn(
                      'text-sm font-bold',
                      v.role === 'client' ? 'text-brand' : 'text-slate-600'
                    )}>
                      Client
                    </span>
                  </button>
                </div>
              </Field>

              {/* Email */}
              <Field label="Email" required htmlFor="login-email" error={err.email} className="mb-5">
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={v.email}
                  onChange={set('email')}
                  placeholder="fa23-bse-117@cuilahore.edu.pk"
                  aria-invalid={!!err.email}
                  className={cn(
                    'h-11 w-full rounded-lg border bg-white px-4 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20',
                    err.email ? 'border-bad focus:border-bad' : 'border-slate-300 focus:border-brand'
                  )}
                />
              </Field>

              {/* Password with show/hide toggle */}
              <Field label="Password" required htmlFor="login-password" error={err.password} className="mb-4">
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={v.password}
                    onChange={set('password')}
                    placeholder="••••••••"
                    aria-invalid={!!err.password}
                    className={cn(
                      'h-11 w-full rounded-lg border bg-white px-4 pr-11 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/20',
                      err.password ? 'border-bad focus:border-bad' : 'border-slate-300 focus:border-brand'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy transition-colors"
                  >
                    {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </Field>

              {/* Remember me & Forgot password */}
              <div className="mb-6 flex items-center justify-between">
                <Checkbox 
                  label="Remember me" 
                  checked={v.remember} 
                  onChange={set('remember')} 
                />
                <Link 
                  to="/forgot-password" 
                  className="text-sm font-semibold text-brand hover:underline transition-all"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Submit button */}
              <Button 
                type="submit" 
                size="lg" 
                className="mb-5 w-full" 
                loading={busy}
              >
                Log in
              </Button>

              {/* Sign up link */}
              <p className="text-center text-sm text-muted">
                New here?{' '}
                <Link 
                  to="/role" 
                  className="font-semibold text-brand hover:underline"
                >
                  Create an account
                </Link>
              </p>

              {/* Secure login notice */}
              <p className="mt-6 text-center text-xs text-slate-400">
                🔒 Secure login for COMSATS members
              </p>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}
