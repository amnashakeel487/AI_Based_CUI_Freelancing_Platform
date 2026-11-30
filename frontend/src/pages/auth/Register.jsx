import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BadgeCheck, CheckCircle2 } from 'lucide-react'
import { Button, Checkbox, Input, Select, cn } from '../../components/ui'
import { validateAccount } from '../../utils/validate'
import { signUp } from '../../services/authService'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

const clientTypes = ['Individual', 'Student project team', 'Organization']

/* ── step definitions ─────────────────────────────────────────────────────── */

function getSteps(isClient) {
  if (isClient) {
    return [
      { id: 'personal', label: 'Personal Info',  desc: 'Your name, contact and account details' },
      { id: 'type',     label: 'Client Details', desc: 'Tell us about your organisation or team' },
      { id: 'security', label: 'Security',       desc: 'Set a secure password' },
    ]
  }
  return [
    { id: 'personal', label: 'Personal Info', desc: 'Your name and contact details' },
    { id: 'account',  label: 'Account',       desc: 'Your COMSATS email' },
    { id: 'security', label: 'Security',      desc: 'Set a secure password' },
  ]
}

/* ── step progress header ─────────────────────────────────────────────────── */

function StepHeader({ steps, current }) {
  return (
    <div className="mb-6">
      <ol className="flex items-center gap-0">
        {steps.map((s, i) => {
          const done    = i < current
          const active  = i === current
          return (
            <li key={s.id} className="flex flex-1 items-center">
              <div className="flex shrink-0 flex-col items-center">
                <span className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all',
                  done   ? 'bg-ok text-white'
                         : active ? 'bg-brand text-white' : 'bg-brand-pale text-muted'
                )}>
                  {done ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                </span>
                <span className={cn('mt-1 whitespace-nowrap text-[10px] font-semibold',
                  active ? 'text-brand' : done ? 'text-ok' : 'text-muted'
                )}>{s.label}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={cn('mx-1 mb-4 h-0.5 flex-1 transition-all', done ? 'bg-ok' : 'bg-brand-pale')} />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ── field-level validation per step ─────────────────────────────────────── */

import { isEmail, isPhone, passwordIssues, REQUIRE_COMSATS_EMAIL, isComsats } from '../../utils/validate'

function validateStep(step, v, isClient) {
  const e = {}
  if (step === 0) {
    if (!v.name.trim())   e.name  = 'Enter your full name.'
    if (!isPhone(v.phone)) e.phone = 'Enter a valid phone number.'
    if (!isClient) {
      // freelancer: collect email in step 1
      if (!isEmail(v.email)) e.email = 'Enter a valid email address.'
      else if (REQUIRE_COMSATS_EMAIL && !isComsats(v.email)) e.email = 'Use your COMSATS email address.'
    }
  }
  if (step === 1) {
    if (isClient) {
      // client type details — clients may use any valid email provider
      if (v.clientType === 'Organization' && !v.org.trim()) e.org = 'Enter the organization name.'
      if (!isEmail(v.email)) e.email = 'Enter a valid email address.'
    } else {
      // freelancer account step — email already collected in step 0 (above) — nothing extra here
    }
  }
  if (step === 2) {
    const pw = passwordIssues(v.password)
    if (pw) e.password = pw
    if (v.confirm !== v.password) e.confirm = 'Passwords do not match.'
    if (!v.terms) e.terms = 'You must accept the terms and privacy policy.'
  }
  return e
}

/* ── main form ────────────────────────────────────────────────────────────── */

function RegisterForm({ role }) {
  const isClient = role === 'client'
  const steps    = getSteps(isClient)
  const nav      = useNavigate()
  const { isAuthenticated } = useAuth()

  const [step, setStep] = useState(0)
  const [v, setV]       = useState({
    name: '', email: '', phone: '',
    org: '', clientType: 'Individual',
    password: '', confirm: '', terms: false,
  })
  const [err, setErr]   = useState({})
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) =>
    setV((prev) => ({ ...prev, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  /* ── next / prev ── */
  const next = () => {
    const errors = validateStep(step, v, isClient)
    setErr(errors)
    if (Object.keys(errors).length) return
    setStep((s) => s + 1)
    setErr({})
  }
  const back = () => { setStep((s) => s - 1); setErr({}) }

  /* ── final submit (step 2) ── */
  const submit = async (e) => {
    e.preventDefault()
    const errors = validateStep(2, v, isClient)
    setErr(errors)
    if (Object.keys(errors).length) return

    setBusy(true)
    try {
      const clientType = isClient ? v.clientType : undefined
      const orgName = isClient ? (v.org.trim() || null) : undefined

      await signUp({
        email: v.email,
        password: v.password,
        full_name: v.name.trim(),
        phone: v.phone.trim(),
        role,
        client_type: clientType,
        organization_name: orgName,
      })

      if (isClient) {
        try {
          sessionStorage.setItem('cui_client_reg_draft', JSON.stringify({
            email: v.email,
            role,
            full_name: v.name.trim(),
            phone: v.phone.trim() || null,
            client_type: clientType,
            organization_name: orgName,
          }))
        } catch { /* ignore storage errors */ }
      }

      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        try {
          await fetch(
            `${import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'}/auth/register-complete`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
              body: JSON.stringify({
                role,
                full_name: v.name.trim(),
                phone: v.phone.trim() || null,
                ...(isClient ? { client_type: clientType, organization_name: orgName } : {}),
              }),
            }
          )
        } catch { /* profile creation handled at login if this fails */ }
        nav(isClient ? '/onboarding/client' : '/onboarding/freelancer')
      } else {
        nav('/verify-email', {
          state: {
            email: v.email,
            role,
            full_name: v.name.trim(),
            phone: v.phone.trim() || null,
            ...(isClient ? { client_type: clientType, organization_name: orgName } : {}),
          },
        })
      }
    } catch (error) {
      setErr({ general: error.message || 'Registration failed. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  if (isAuthenticated) {
    return <Navigate to={isClient ? '/client/dashboard' : '/freelancer/dashboard'} replace />
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <Link
          to="/role"
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Change role
        </Link>
        <h1 className="text-2xl font-extrabold text-navy">
          {isClient ? 'Create your client account' : 'Create your freelancer account'}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {steps[step].desc} · Step {step + 1} of {steps.length}
        </p>
      </div>

      {/* Step progress */}
      <StepHeader steps={steps} current={step} />

      {/* General error */}
      {err.general && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-bad">
          {err.general}
        </div>
      )}

      <form onSubmit={submit} noValidate>
        {/* ── Step 0: Personal Info ── */}
        {step === 0 && (
          <div className="space-y-4">
            <Input label="Full name" name="name" required value={v.name} onChange={set('name')}
              error={err.name} autoComplete="name" placeholder="Muhammad Ali" />
            <Input label="Phone number" name="phone" type="tel" required value={v.phone} onChange={set('phone')}
              error={err.phone} autoComplete="tel" placeholder="+92 300 0000000" />
            {/* Freelancers give email here too */}
            {!isClient && (
              <Input label="COMSATS email" name="email" type="email" required value={v.email} onChange={set('email')}
                error={err.email} autoComplete="email" placeholder="name@cuilahore.edu.pk" />
            )}
          </div>
        )}

        {/* ── Step 1 (client): Type + email | (freelancer): email already done ── */}
        {step === 1 && (
          <div className="space-y-4">
            {isClient ? (
              <>
                <Input label="Email Address" name="email" type="email" required value={v.email} onChange={set('email')}
                  error={err.email} autoComplete="email" placeholder="you@example.com" />
                <Select label="Client type" name="clientType" value={v.clientType} onChange={set('clientType')}
                  options={clientTypes} />
                <Input
                  label={v.clientType === 'Organization' ? 'Organization name *' : 'Organization / team name (optional)'}
                  name="org" required={v.clientType === 'Organization'} value={v.org} onChange={set('org')}
                  error={err.org}
                />
              </>
            ) : (
              /* Freelancer: step 1 is "Account" — email was collected in step 0, so just confirm */
              <div className="rounded-xl border border-line bg-page p-4">
                <div className="flex items-start gap-2">
                  <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-ok" />
                  <div>
                    <p className="text-sm font-semibold text-navy">Email address confirmed</p>
                    <p className="mt-0.5 text-sm text-muted">{v.email}</p>
                    <button type="button" onClick={back}
                      className="mt-1 text-xs font-semibold text-brand hover:underline">
                      Change email
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Step 2: Security ── */}
        {step === 2 && (
          <div className="space-y-4">
            <Input label="Password" name="password" type="password" required value={v.password}
              onChange={set('password')} error={err.password}
              hint="At least 8 characters with a letter and a number." autoComplete="new-password" />
            <Input label="Confirm password" name="confirm" type="password" required value={v.confirm}
              onChange={set('confirm')} error={err.confirm} autoComplete="new-password" />
            <Checkbox checked={v.terms} onChange={set('terms')} error={err.terms}
              label={<>I agree to the <a href="#terms" className="font-semibold text-brand">Terms</a> and <a href="#privacy" className="font-semibold text-brand">Privacy Policy</a>.</>} />
          </div>
        )}

        {/* ── Navigation buttons ── */}
        <div className={cn('mt-6 flex gap-3', step > 0 ? 'justify-between' : 'justify-end')}>
          {step > 0 && (
            <Button type="button" variant="outline" onClick={back}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          )}
          {step < steps.length - 1 ? (
            <Button type="button" onClick={next}>
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" size="lg" loading={busy} className="flex-1">
              Create account
            </Button>
          )}
        </div>
      </form>

      {step === 0 && (
        <p className="text-center text-sm text-muted">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand hover:underline">Log in</Link>
        </p>
      )}
    </div>
  )
}

export const FreelancerRegister = () => <RegisterForm role="freelancer" />
export const ClientRegister    = () => <RegisterForm role="client" />
