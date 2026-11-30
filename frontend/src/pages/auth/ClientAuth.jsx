/**
 * Client Authentication Selection — /client/auth
 *
 * Presents two options to a returning or new client:
 *   A) Create a new account  →  /register/client  (existing 3-step form)
 *   B) Login as client       →  /login            (existing shared login; routes by role)
 *
 * Preserves all existing registration/login logic — no duplication.
 */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
  Users,
  Zap,
} from 'lucide-react'
import { cn } from '../../components/ui'

const registerHighlights = [
  { icon: Zap, label: 'Post requirements in minutes' },
  { icon: User, label: 'Discover skilled COMSATS talent' },
  { icon: TrendingUp, label: 'Track proposals and progress' },
]

const loginHighlights = [
  { icon: Zap, label: 'Access your active projects' },
  { icon: User, label: 'Review and respond to proposals' },
  { icon: TrendingUp, label: 'Collaborate with your freelancers' },
]

export default function ClientAuth() {
  const nav = useNavigate()
  const [tab, setTab] = useState('register') // 'register' | 'login'
  const [showPw, setShowPw] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })

  const handleChange = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (tab === 'register') {
      nav('/register/client', {
        state: {
          prefill: {
            full_name: form.fullName,
            email: form.email,
          },
        },
      })
    } else {
      nav('/login', {
        state: {
          prefill: {
            email: form.email,
            role: 'client',
          },
        },
      })
    }
  }

  const highlights = tab === 'register' ? registerHighlights : loginHighlights

  return (
    <div className="font-sans grid grid-cols-1 min-[901px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] min-h-screen bg-[#F4F7FB] text-[#0B2347]">
      {/* Left Panel */}
      <section className="relative overflow-hidden bg-[#0E2A50] text-white px-6 py-8 gap-7 min-[901px]:px-14 min-[901px]:py-12 min-[901px]:gap-0 flex flex-col justify-between">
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
        <div className="relative z-10 flex items-center gap-3 font-extrabold text-[22px] tracking-[-0.02em]">
          <div className="w-[42px] h-[42px] rounded-[12px] bg-[#1560E6] flex items-center justify-center text-[16px] font-extrabold shadow-[0_8px_20px_rgba(21,96,230,0.45)]">
            CF
          </div>
          CUI Freelance
        </div>

        {/* Content */}
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-[14px] py-[6px] rounded-full bg-white/[0.08] border border-white/[0.14] text-[13px] font-semibold text-[#CFE0FF] mb-[22px]">
            <span className="w-2 h-2 rounded-full bg-[#4FA0FF]" />
            Built for the CUI community
          </div>

          <h1 className="m-0 mb-[18px] text-[34px] min-[901px]:text-[52px] leading-[1.08] font-extrabold tracking-[-0.03em] max-w-[520px]">
            Real projects for the <span className="text-[#5AA2FF]">CUI community.</span>
          </h1>

          <p className="m-0 mb-[34px] text-[17px] leading-[1.6] text-[#B9C8E0] max-w-[470px]">
            Connect with talented students and trusted clients from your own university, and turn your skills into real experience.
          </p>

          <div className="flex flex-col gap-[14px] max-w-[480px]">
            <div className="flex items-center gap-[14px] px-4 py-[14px] rounded-[14px] bg-white/[0.06] border border-white/[0.10]">
              <div className="flex-none w-10 h-10 rounded-[10px] bg-[#1560E6]/[0.28] flex items-center justify-center">
                <Users size={22} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[15px] font-bold">Your own university network</b>
                <small className="text-[13px] text-[#A9BAD6]">Freelancers and clients from CUI</small>
              </div>
            </div>

            <div className="flex items-center gap-[14px] px-4 py-[14px] rounded-[14px] bg-white/[0.06] border border-white/[0.10]">
              <div className="flex-none w-10 h-10 rounded-[10px] bg-[#1560E6]/[0.28] flex items-center justify-center">
                <Sparkles size={22} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[15px] font-bold">Smart matching</b>
                <small className="text-[13px] text-[#A9BAD6]">Based on skills and project needs</small>
              </div>
            </div>

            <div className="flex items-center gap-[14px] px-4 py-[14px] rounded-[14px] bg-white/[0.06] border border-white/[0.10]">
              <div className="flex-none w-10 h-10 rounded-[10px] bg-[#1560E6]/[0.28] flex items-center justify-center">
                <ShieldCheck size={22} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[15px] font-bold">Verified members only</b>
                <small className="text-[13px] text-[#A9BAD6]">COMSATS email required to join</small>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-[13px] text-[#8FA3C4]">
          © CUI Freelance prototype
        </div>
      </section>

      {/* Right Panel */}
      <section className="flex flex-col px-4 pt-5 pb-8 min-[901px]:px-14 min-[901px]:pt-9 min-[901px]:pb-10">
        {/* Top Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[#5B6B82] hover:text-[#1560E6] no-underline min-h-[44px] transition-colors"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to home
          </Link>
          <ChevronRight size={14} className="text-[#94A3B8]" aria-hidden="true" />
          <Link
            to="/role"
            className="inline-flex items-center text-[#1560E6] hover:text-[#0E47B0] no-underline min-h-[44px] transition-colors"
          >
            Back to role selection
          </Link>
        </div>

        {/* Centered Auth Card Container */}
        <div className="flex-1 flex items-center justify-center py-4">
          <div className="w-full max-w-[460px]">
            {/* Header */}
            <div className="text-center mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D5DFEE] bg-white px-3.5 py-1 text-[12px] font-semibold text-[#41536E] shadow-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-[#1560E6]" aria-hidden="true" />
                COMSATS community platform
              </span>
              <h2 className="mt-3.5 mb-2 text-[30px] min-[901px]:text-[32px] font-extrabold tracking-[-0.025em] text-[#0B2347] leading-tight">
                Welcome to CUI Freelance
              </h2>
              <p className="m-0 text-[14px] leading-[1.55] text-[#5B6B82]">
                As a client you can post projects, receive proposals from verified COMSATS students, and manage your work end-to-end, all in one platform built for the university community.
              </p>
            </div>

            {/* White Card */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="w-full bg-white rounded-[24px] p-6 sm:p-8 shadow-[0_24px_60px_-20px_rgba(14,42,80,0.18),0_2px_6px_rgba(14,42,80,0.05)] border border-[#E3EAF4]"
            >
              {/* Segmented Tabs */}
              <div
                role="tablist"
                aria-label="Client authentication mode"
                className="grid grid-cols-2 rounded-[12px] bg-[#F4F7FB] p-1 mb-6 border border-[#E3EAF4]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'register'}
                  onClick={() => setTab('register')}
                  className={cn(
                    'h-[40px] rounded-[9px] text-[14px] transition-all cursor-pointer',
                    tab === 'register'
                      ? 'bg-white text-[#1560E6] font-bold shadow-[0_2px_6px_rgba(14,42,80,0.08)]'
                      : 'bg-transparent text-[#5B6B82] font-semibold hover:text-[#0B2347]'
                  )}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'login'}
                  onClick={() => setTab('login')}
                  className={cn(
                    'h-[40px] rounded-[9px] text-[14px] transition-all cursor-pointer',
                    tab === 'login'
                      ? 'bg-white text-[#1560E6] font-bold shadow-[0_2px_6px_rgba(14,42,80,0.08)]'
                      : 'bg-transparent text-[#5B6B82] font-semibold hover:text-[#0B2347]'
                  )}
                >
                  Sign In
                </button>
              </div>

              {/* Fields */}
              {tab === 'register' && (
                <div className="mb-4">
                  <label htmlFor="ca-name" className="block text-[13.5px] font-semibold mb-1.5 text-[#0B2347]">
                    Full name
                  </label>
                  <div className="relative flex items-center">
                    <User size={17} color="#7A8BA6" strokeWidth={1.8} className="pointer-events-none absolute left-3.5" aria-hidden="true" />
                    <input
                      id="ca-name"
                      type="text"
                      placeholder="Your full name"
                      value={form.fullName}
                      onChange={handleChange('fullName')}
                      className="w-full h-[46px] rounded-[12px] border-[1.5px] border-[#D5DFEE] bg-[#F7F9FD] pl-10 pr-3.5 text-[14.5px] font-medium text-[#0B2347] placeholder:text-[#8FA3C4] outline-none transition-all focus:border-[#1560E6] focus:bg-white focus:shadow-[0_0_0_4px_rgba(21,96,230,0.12)]"
                    />
                  </div>
                </div>
              )}

              <div className="mb-4">
                <label htmlFor="ca-email" className="block text-[13.5px] font-semibold mb-1.5 text-[#0B2347]">
                  COMSATS email
                </label>
                <div className="relative flex items-center">
                  <Mail size={17} color="#7A8BA6" strokeWidth={1.8} className="pointer-events-none absolute left-3.5" aria-hidden="true" />
                  <input
                    id="ca-email"
                    type="email"
                    placeholder="name@cuivehari.edu.pk"
                    value={form.email}
                    onChange={handleChange('email')}
                    className="w-full h-[46px] rounded-[12px] border-[1.5px] border-[#D5DFEE] bg-[#F7F9FD] pl-10 pr-3.5 text-[14.5px] font-medium text-[#0B2347] placeholder:text-[#8FA3C4] outline-none transition-all focus:border-[#1560E6] focus:bg-white focus:shadow-[0_0_0_4px_rgba(21,96,230,0.12)]"
                  />
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="ca-pw" className="block text-[13.5px] font-semibold mb-1.5 text-[#0B2347]">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock size={17} color="#7A8BA6" strokeWidth={1.8} className="pointer-events-none absolute left-3.5" aria-hidden="true" />
                  <input
                    id="ca-pw"
                    type={showPw ? 'text' : 'password'}
                    placeholder={tab === 'register' ? 'Create a password' : 'Enter your password'}
                    value={form.password}
                    onChange={handleChange('password')}
                    className="w-full h-[46px] rounded-[12px] border-[1.5px] border-[#D5DFEE] bg-[#F7F9FD] pl-10 pr-11 text-[14.5px] font-medium text-[#0B2347] placeholder:text-[#8FA3C4] outline-none transition-all focus:border-[#1560E6] focus:bg-white focus:shadow-[0_0_0_4px_rgba(21,96,230,0.12)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-1 w-10 h-10 border-0 bg-transparent flex items-center justify-center cursor-pointer"
                  >
                    {showPw ? <EyeOff size={18} color="#5B6B82" /> : <Eye size={18} color="#5B6B82" />}
                  </button>
                </div>
              </div>

              {tab === 'register' ? (
                <p className="flex items-center gap-1.5 m-0 mb-5 text-[12px] text-[#5B6B82]">
                  <Info size={14} className="shrink-0 text-[#7A8BA6]" aria-hidden="true" />
                  A COMSATS email is required to join.
                </p>
              ) : (
                <div className="flex justify-end mb-5">
                  <Link to="/forgot-password" className="text-[13px] font-semibold text-[#1560E6] no-underline hover:underline">
                    Forgot password?
                  </Link>
                </div>
              )}

              {/* Primary CTA */}
              <button
                type="submit"
                className="w-full h-[50px] border-0 rounded-[12px] bg-[#1560E6] hover:bg-[#0F52C8] text-white font-bold text-[15px] cursor-pointer shadow-[0_10px_22px_-6px_rgba(21,96,230,0.5)] transition-colors inline-flex items-center justify-center gap-2"
              >
                {tab === 'register' ? 'Create Client Account' : 'Login as Client'}
                <ArrowRight size={17} aria-hidden="true" />
              </button>

              {/* 3 Feature Highlights */}
              <div className="mt-6 pt-5 border-t border-[#E3EAF4] grid grid-cols-3 gap-2.5 text-center">
                {highlights.map((h) => (
                  <div key={h.label} className="flex flex-col items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#EEF4FF] text-[#1560E6]">
                      <h.icon size={17} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <span className="text-[11.5px] leading-[1.35] font-medium text-[#5B6B82]">
                      {h.label}
                    </span>
                  </div>
                ))}
              </div>
            </form>

            {/* Footer Link */}
            <p className="mt-5 mb-0 text-center text-[13.5px] text-[#5B6B82]">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[#1560E6] no-underline hover:underline">
                Login as Client
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
