import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, UserCircle, Briefcase, Users, Sparkles, ShieldCheck, ArrowLeft, Mail, Lock } from 'lucide-react'
import { Button, cn } from '../../components/ui'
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
    <div style={{ 
      fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1.05fr) minmax(0, 1fr)',
      minHeight: '100vh',
      background: '#F4F7FB',
      color: '#0B2347'
    }}>
      {/* Left Panel */}
      <section style={{
        position: 'relative',
        overflow: 'hidden',
        background: '#0E2A50',
        color: '#fff',
        padding: '48px 56px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}>
        {/* Background Glows */}
        <div style={{
          position: 'absolute',
          width: '520px',
          height: '520px',
          borderRadius: '50%',
          background: '#1560E6',
          opacity: 0.22,
          filter: 'blur(90px)',
          top: '-160px',
          right: '-180px'
        }} />
        <div style={{
          position: 'absolute',
          width: '420px',
          height: '420px',
          borderRadius: '50%',
          background: '#1560E6',
          opacity: 0.14,
          filter: 'blur(90px)',
          bottom: '-160px',
          left: '-140px'
        }} />
        
        {/* Logo */}
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '12px', fontWeight: 800, fontSize: '22px', letterSpacing: '-0.02em' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: '#1560E6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            fontWeight: 800,
            boxShadow: '0 8px 20px rgba(21, 96, 230, 0.45)'
          }}>CF</div>
          CUI Freelance
        </div>

        {/* Content */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            fontSize: '13px',
            fontWeight: 600,
            color: '#CFE0FF',
            marginBottom: '22px'
          }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4FA0FF' }} />
            Built for the CUI community
          </div>
          
          <h1 style={{
            margin: '0 0 18px',
            fontSize: '52px',
            lineHeight: 1.08,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            maxWidth: '520px'
          }}>
            Real projects for the <span style={{ color: '#5AA2FF' }}>CUI community.</span>
          </h1>
          
          <p style={{
            margin: '0 0 34px',
            fontSize: '17px',
            lineHeight: 1.6,
            color: '#B9C8E0',
            maxWidth: '470px'
          }}>
            Connect with talented students and trusted clients from your own university, and turn your skills into real experience.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '480px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              padding: '14px 16px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.10)'
            }}>
              <div style={{
                flexShrink: 0,
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(21, 96, 230, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Users size={22} color="#7DB2FF" strokeWidth={1.8} />
              </div>
              <div>
                <div style={{ display: 'block', fontSize: '15px', fontWeight: 700 }}>Your own university network</div>
                <small style={{ fontSize: '13px', color: '#A9BAD6' }}>Freelancers and clients from CUI</small>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              padding: '14px 16px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.10)'
            }}>
              <div style={{
                flexShrink: 0,
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(21, 96, 230, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Sparkles size={22} color="#7DB2FF" strokeWidth={1.8} />
              </div>
              <div>
                <div style={{ display: 'block', fontSize: '15px', fontWeight: 700 }}>Smart matching</div>
                <small style={{ fontSize: '13px', color: '#A9BAD6' }}>Based on skills and project needs</small>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              padding: '14px 16px',
              borderRadius: '14px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.10)'
            }}>
              <div style={{
                flexShrink: 0,
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: 'rgba(21, 96, 230, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <ShieldCheck size={22} color="#7DB2FF" strokeWidth={1.8} />
              </div>
              <div>
                <div style={{ display: 'block', fontSize: '15px', fontWeight: 700 }}>Verified members only</div>
                <small style={{ fontSize: '13px', color: '#A9BAD6' }}>COMSATS email required to join</small>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ position: 'relative', zIndex: 1, fontSize: '13px', color: '#8FA3C4' }}>
          © CUI Freelance prototype
        </div>
      </section>

      {/* Right Panel */}
      <section style={{
        display: 'flex',
        flexDirection: 'column',
        padding: '36px 56px 40px'
      }}>
        <Link to="/" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          color: '#1560E6',
          fontWeight: 600,
          fontSize: '15px',
          textDecoration: 'none',
          alignSelf: 'flex-start',
          minHeight: '44px'
        }}>
          <ArrowLeft size={18} />
          Back to home
        </Link>

        <div style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <form onSubmit={submit} noValidate style={{
            width: '100%',
            maxWidth: '480px',
            background: '#fff',
            borderRadius: '24px',
            padding: '40px',
            boxShadow: '0 24px 60px -20px rgba(14, 42, 80, 0.22), 0 2px 6px rgba(14, 42, 80, 0.06)',
            border: '1px solid #E3EAF4'
          }}>
            <h2 style={{
              margin: '0 0 6px',
              fontSize: '32px',
              fontWeight: 800,
              letterSpacing: '-0.025em',
              color: '#0B2347'
            }}>Log in</h2>
            
            <p style={{
              margin: '0 0 26px',
              color: '#5B6B82',
              fontSize: '15px'
            }}>Welcome back to CUI Freelance.</p>

            {err.general && (
              <div role="alert" style={{
                marginBottom: '20px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: '#FEE',
                border: '1px solid #FCC',
                color: '#C00',
                fontSize: '14px'
              }}>
                {err.general}
              </div>
            )}

            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: 600,
              marginBottom: '8px',
              color: '#0B2347'
            }}>
              I am a <span style={{ color: '#D92D3A', fontStyle: 'normal' }}>*</span>
            </label>

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              marginBottom: '22px'
            }}>
              <button
                type="button"
                onClick={() => setV({ ...v, role: 'freelancer' })}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  minHeight: '92px',
                  justifyContent: 'center',
                  borderRadius: '14px',
                  border: v.role === 'freelancer' ? '1.5px solid #1560E6' : '1.5px solid #D5DFEE',
                  background: v.role === 'freelancer' ? '#EEF4FF' : '#fff',
                  font: "600 15px 'Plus Jakarta Sans', sans-serif",
                  color: v.role === 'freelancer' ? '#1560E6' : '#41536E',
                  cursor: 'pointer',
                  boxShadow: v.role === 'freelancer' ? '0 0 0 4px rgba(21, 96, 230, 0.12)' : 'none'
                }}
              >
                <UserCircle size={28} strokeWidth={1.7} />
                Freelancer
              </button>

              <button
                type="button"
                onClick={() => setV({ ...v, role: 'client' })}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  minHeight: '92px',
                  justifyContent: 'center',
                  borderRadius: '14px',
                  border: v.role === 'client' ? '1.5px solid #1560E6' : '1.5px solid #D5DFEE',
                  background: v.role === 'client' ? '#EEF4FF' : '#fff',
                  font: "600 15px 'Plus Jakarta Sans', sans-serif",
                  color: v.role === 'client' ? '#1560E6' : '#41536E',
                  cursor: 'pointer',
                  boxShadow: v.role === 'client' ? '0 0 0 4px rgba(21, 96, 230, 0.12)' : 'none'
                }}
              >
                <Briefcase size={28} strokeWidth={1.7} />
                Client
              </button>
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label htmlFor="em" style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: 600,
                marginBottom: '8px',
                color: '#0B2347'
              }}>
                Email <span style={{ color: '#D92D3A', fontStyle: 'normal' }}>*</span>
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Mail size={18} color="#7A8BA6" strokeWidth={1.8} style={{ position: 'absolute', left: '14px' }} />
                <input
                  id="em"
                  type="email"
                  value={v.email}
                  onChange={set('email')}
                  style={{
                    width: '100%',
                    height: '50px',
                    borderRadius: '12px',
                    border: '1.5px solid #D5DFEE',
                    background: '#F7F9FD',
                    padding: '0 44px',
                    font: "500 15px 'Plus Jakarta Sans', sans-serif",
                    color: '#0B2347',
                    outline: 'none'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#1560E6'
                    e.target.style.background = '#fff'
                    e.target.style.boxShadow = '0 0 0 4px rgba(21, 96, 230, 0.12)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#D5DFEE'
                    e.target.style.background = '#F7F9FD'
                    e.target.style.boxShadow = 'none'
                  }}
                />
              </div>
              {err.email && <p style={{ marginTop: '6px', fontSize: '13px', color: '#D92D3A' }}>{err.email}</p>}
            </div>

            <div style={{ marginBottom: '18px' }}>
              <label htmlFor="pw" style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: 600,
                marginBottom: '8px',
                color: '#0B2347'
              }}>
                Password <span style={{ color: '#D92D3A', fontStyle: 'normal' }}>*</span>
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock size={18} color="#7A8BA6" strokeWidth={1.8} style={{ position: 'absolute', left: '14px' }} />
                <input
                  id="pw"
                  type={showPw ? 'text' : 'password'}
                  value={v.password}
                  onChange={set('password')}
                  style={{
                    width: '100%',
                    height: '50px',
                    borderRadius: '12px',
                    border: '1.5px solid #D5DFEE',
                    background: '#F7F9FD',
                    padding: '0 44px',
                    font: "500 15px 'Plus Jakarta Sans', sans-serif",
                    color: '#0B2347',
                    outline: 'none'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#1560E6'
                    e.target.style.background = '#fff'
                    e.target.style.boxShadow = '0 0 0 4px rgba(21, 96, 230, 0.12)'
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#D5DFEE'
                    e.target.style.background = '#F7F9FD'
                    e.target.style.boxShadow = 'none'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  style={{
                    position: 'absolute',
                    right: '4px',
                    width: '44px',
                    height: '44px',
                    border: 0,
                    background: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  {showPw ? <EyeOff size={20} color="#5B6B82" strokeWidth={1.8} /> : <Eye size={20} color="#5B6B82" strokeWidth={1.8} />}
                </button>
              </div>
              {err.password && <p style={{ marginTop: '6px', fontSize: '13px', color: '#D92D3A' }}>{err.password}</p>}
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              margin: '4px 0 24px',
              fontSize: '14px'
            }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontWeight: 500,
                color: '#41536E',
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  checked={v.remember}
                  onChange={set('remember')}
                  style={{
                    width: '18px',
                    height: '18px',
                    accentColor: '#1560E6',
                    cursor: 'pointer'
                  }}
                />
                Remember me
              </label>
              <Link to="/forgot-password" style={{
                color: '#1560E6',
                fontWeight: 600,
                textDecoration: 'none'
              }}>
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={busy}
              style={{
                width: '100%',
                height: '54px',
                border: 0,
                borderRadius: '12px',
                background: busy ? '#8FA3C4' : '#1560E6',
                color: '#fff',
                font: "700 16px 'Plus Jakarta Sans', sans-serif",
                cursor: busy ? 'not-allowed' : 'pointer',
                boxShadow: '0 10px 22px -6px rgba(21, 96, 230, 0.55)'
              }}
            >
              {busy ? 'Logging in...' : 'Log in'}
            </button>

            <p style={{
              margin: '22px 0 0',
              textAlign: 'center',
              fontSize: '14px',
              color: '#5B6B82'
            }}>
              New here?{' '}
              <Link to="/role" style={{
                color: '#1560E6',
                fontWeight: 700,
                textDecoration: 'none'
              }}>
                Create an account
              </Link>
            </p>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '20px',
              fontSize: '13px',
              color: '#5B6B82'
            }}>
              <Lock size={15} strokeWidth={1.8} />
              Secure login for COMSATS members
            </div>
          </form>
        </div>
      </section>
    </div>
  )
}
