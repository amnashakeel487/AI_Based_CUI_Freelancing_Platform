import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, UserCircle, Briefcase, Users, Sparkles, ShieldCheck, ArrowLeft, Mail, Lock } from 'lucide-react'
import { cn } from '../../components/ui'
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
        // Backend unreachable — handled by metadata fallback below
      }

      if (!profile) {
        // Backend unreachable or returned non-OK — route by Supabase metadata
        // with safe defaults to prevent an onboarding loop for existing accounts.
        const meta = data.session?.user?.user_metadata || {}
        profile = {
          role: meta.role || v.role,
          approval_status: 'approved',
          onboarding_complete: true,
        }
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
    <div className="font-sans grid grid-cols-1 min-[901px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] min-h-screen min-[901px]:h-screen bg-[#F4F7FB] text-[#0B2347]">
      {/* Left Panel */}
      <section className="relative overflow-hidden bg-[#0E2A50] text-white px-6 py-7 gap-6 min-[901px]:px-12 min-[901px]:py-8 min-[901px]:gap-0 flex flex-col justify-between">
        {/* Background Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[520px] h-[520px] rounded-full bg-[#1560E6] opacity-[0.22] blur-[90px] -top-[160px] -right-[180px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-[#1560E6] opacity-[0.14] blur-[90px] -bottom-[160px] -left-[140px]"
        />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3 font-extrabold text-[20px] tracking-[-0.02em]">
          <div className="w-[38px] h-[38px] rounded-[11px] bg-[#1560E6] flex items-center justify-center text-[15px] font-extrabold shadow-[0_8px_20px_rgba(21,96,230,0.45)]">
            CF
          </div>
          CUI Freelance
        </div>

        {/* Content */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-[12px] py-[5px] rounded-full bg-white/[0.08] border border-white/[0.14] text-[12.5px] font-semibold text-[#CFE0FF] mb-4">
            <span className="w-2 h-2 rounded-full bg-[#4FA0FF]" />
            Built for the CUI community
          </div>

          <h1 className="m-0 mb-3.5 text-[32px] min-[901px]:text-[42px] xl:text-[48px] leading-[1.08] font-extrabold tracking-[-0.03em] max-w-[500px]">
            Real projects for the <span className="text-[#5AA2FF]">CUI community.</span>
          </h1>

          <p className="m-0 mb-6 text-[15.5px] leading-[1.55] text-[#B9C8E0] max-w-[460px]">
            Connect with talented students and trusted clients from your own university, and turn your skills into real experience.
          </p>

          <div className="flex flex-col gap-2.5 max-w-[460px]">
            <div className="flex items-center gap-3.5 px-4 py-3 rounded-[14px] bg-white/[0.06] border border-white/[0.10]">
              <div className="flex-none w-9 h-9 rounded-[10px] bg-[#1560E6]/[0.28] flex items-center justify-center">
                <Users size={20} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[14.5px] font-bold">Your own university network</b>
                <small className="text-[12.5px] text-[#A9BAD6]">Freelancers and clients from CUI</small>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-4 py-3 rounded-[14px] bg-white/[0.06] border border-white/[0.10]">
              <div className="flex-none w-9 h-9 rounded-[10px] bg-[#1560E6]/[0.28] flex items-center justify-center">
                <Sparkles size={20} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[14.5px] font-bold">Smart matching</b>
                <small className="text-[12.5px] text-[#A9BAD6]">Based on skills and project needs</small>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-4 py-3 rounded-[14px] bg-white/[0.06] border border-white/[0.10]">
              <div className="flex-none w-9 h-9 rounded-[10px] bg-[#1560E6]/[0.28] flex items-center justify-center">
                <ShieldCheck size={20} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[14.5px] font-bold">Verified members only</b>
                <small className="text-[12.5px] text-[#A9BAD6]">COMSATS email required to join</small>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-[12.5px] text-[#8FA3C4]">
          © CUI Freelance prototype
        </div>
      </section>

      {/* Right Panel */}
      <section className="flex flex-col px-4 pt-4 pb-6 min-[901px]:px-12 min-[901px]:py-5 min-[901px]:overflow-y-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[#1560E6] hover:text-[#0E47B0] font-semibold text-[14.5px] no-underline self-start min-h-[36px] transition-colors"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Back to home
        </Link>

        <div className="flex-1 flex items-center justify-center py-2">
          <form
            onSubmit={submit}
            noValidate
            className="w-full max-w-[460px] bg-white rounded-[22px] px-5 py-6 min-[901px]:px-8 min-[901px]:py-7 shadow-[0_24px_60px_-20px_rgba(14,42,80,0.22),0_2px_6px_rgba(14,42,80,0.06)] border border-[#E3EAF4]"
          >
            <h2 className="m-0 mb-1 text-[28px] font-extrabold tracking-[-0.025em] text-[#0B2347]">
              Log in
            </h2>
            <p className="m-0 mb-4 text-[#5B6B82] text-[14.5px]">
              Welcome back to CUI Freelance.
            </p>

            {err.general && (
              <div
                role="alert"
                className="mb-4 px-3.5 py-2.5 rounded-[12px] bg-[#FEE] border border-[#FCC] text-[#C00] text-[13.5px]"
              >
                {err.general}
              </div>
            )}

            <span className="block text-[13.5px] font-semibold mb-1.5 text-[#0B2347]">
              I am a <i className="text-[#D92D3A] not-italic">*</i>
            </span>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                type="button"
                aria-pressed={v.role === 'freelancer'}
                onClick={() => setV({ ...v, role: 'freelancer' })}
                className={cn(
                  'flex flex-col items-center justify-center gap-1.5 min-h-[76px] rounded-[14px] border-[1.5px] font-semibold text-[14.5px] cursor-pointer transition-all',
                  v.role === 'freelancer'
                    ? 'border-[#1560E6] bg-[#EEF4FF] text-[#1560E6] shadow-[0_0_0_4px_rgba(21,96,230,0.12)]'
                    : 'border-[#D5DFEE] bg-white text-[#41536E] hover:border-[#1560E6]/50'
                )}
              >
                <UserCircle size={25} strokeWidth={1.7} aria-hidden="true" />
                Freelancer
              </button>

              <button
                type="button"
                aria-pressed={v.role === 'client'}
                onClick={() => setV({ ...v, role: 'client' })}
                className={cn(
                  'flex flex-col items-center justify-center gap-1.5 min-h-[76px] rounded-[14px] border-[1.5px] font-semibold text-[14.5px] cursor-pointer transition-all',
                  v.role === 'client'
                    ? 'border-[#1560E6] bg-[#EEF4FF] text-[#1560E6] shadow-[0_0_0_4px_rgba(21,96,230,0.12)]'
                    : 'border-[#D5DFEE] bg-white text-[#41536E] hover:border-[#1560E6]/50'
                )}
              >
                <Briefcase size={25} strokeWidth={1.7} aria-hidden="true" />
                Client
              </button>
            </div>
            {err.role && <p className="-mt-2 mb-3 text-[13px] text-[#D92D3A]">{err.role}</p>}

            <div className="mb-3.5">
              <label htmlFor="em" className="block text-[13.5px] font-semibold mb-1.5 text-[#0B2347]">
                Email <i className="text-[#D92D3A] not-italic">*</i>
              </label>
              <div className="relative flex items-center">
                <Mail size={17} color="#7A8BA6" strokeWidth={1.8} className="pointer-events-none absolute left-[14px]" aria-hidden="true" />
                <input
                  id="em"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={v.email}
                  onChange={set('email')}
                  aria-invalid={!!err.email}
                  className={cn(
                    'w-full h-[44px] rounded-[12px] border-[1.5px] bg-[#F7F9FD] px-[42px] text-[14.5px] font-medium text-[#0B2347] outline-none transition-all focus:border-[#1560E6] focus:bg-white focus:shadow-[0_0_0_4px_rgba(21,96,230,0.12)]',
                    err.email ? 'border-[#D92D3A]' : 'border-[#D5DFEE]'
                  )}
                />
              </div>
              {err.email && <p className="mt-1 text-[12.5px] text-[#D92D3A]">{err.email}</p>}
            </div>

            <div className="mb-3.5">
              <label htmlFor="pw" className="block text-[13.5px] font-semibold mb-1.5 text-[#0B2347]">
                Password <i className="text-[#D92D3A] not-italic">*</i>
              </label>
              <div className="relative flex items-center">
                <Lock size={17} color="#7A8BA6" strokeWidth={1.8} className="pointer-events-none absolute left-[14px]" aria-hidden="true" />
                <input
                  id="pw"
                  name="password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={v.password}
                  onChange={set('password')}
                  aria-invalid={!!err.password}
                  className={cn(
                    'w-full h-[44px] rounded-[12px] border-[1.5px] bg-[#F7F9FD] px-[42px] text-[14.5px] font-medium text-[#0B2347] outline-none transition-all focus:border-[#1560E6] focus:bg-white focus:shadow-[0_0_0_4px_rgba(21,96,230,0.12)]',
                    err.password ? 'border-[#D92D3A]' : 'border-[#D5DFEE]'
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-1 w-[40px] h-[40px] border-0 bg-transparent flex items-center justify-center cursor-pointer"
                >
                  {showPw ? <EyeOff size={19} color="#5B6B82" strokeWidth={1.8} /> : <Eye size={19} color="#5B6B82" strokeWidth={1.8} />}
                </button>
              </div>
              {err.password && <p className="mt-1 text-[12.5px] text-[#D92D3A]">{err.password}</p>}
            </div>

            <div className="flex justify-between items-center mt-1 mb-4 text-[13.5px]">
              <label className="flex items-center gap-2.5 font-medium text-[#41536E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={v.remember}
                  onChange={set('remember')}
                  className="w-[17px] h-[17px] accent-[#1560E6] cursor-pointer"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="text-[#1560E6] font-semibold no-underline hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-[48px] border-0 rounded-[12px] bg-[#1560E6] hover:bg-[#0F52C8] disabled:bg-[#8FA3C4] text-white font-bold text-[15.5px] cursor-pointer disabled:cursor-not-allowed shadow-[0_10px_22px_-6px_rgba(21,96,230,0.55)] transition-colors"
            >
              {busy ? 'Logging in...' : 'Log in'}
            </button>

            <p className="mt-4 mb-0 text-center text-[13.5px] text-[#5B6B82]">
              New here?{' '}
              <Link to="/role" className="text-[#1560E6] font-bold no-underline hover:underline">
                Create an account
              </Link>
            </p>

            <div className="flex items-center justify-center gap-2 mt-3.5 text-[12.5px] text-[#5B6B82]">
              <Lock size={14} strokeWidth={1.8} aria-hidden="true" />
              Secure login for COMSATS members
            </div>
          </form>
        </div>
      </section>
    </div>
  )
}
