import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { Button, useToast } from '../../components/ui'
import { completeRegistration } from '../../services/authService'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

export default function EmailVerification() {
  const { state } = useLocation()
  const nav = useNavigate()
  const toast = useToast()
  const { reloadUser } = useAuth()
  const [status, setStatus] = useState('waiting') // waiting | verifying | done | error
  const [errorMsg, setErrorMsg] = useState('')
  let savedDraft = null
  try {
    savedDraft = JSON.parse(sessionStorage.getItem('cui_client_reg_draft') || 'null')
  } catch {
    savedDraft = null
  }
  const effectiveRole = state?.role || savedDraft?.role || 'freelancer'
  const effectiveEmail = state?.email || savedDraft?.email || ''
  const target = effectiveRole === 'client' ? '/onboarding/client' : '/onboarding/freelancer'

  // Handle magic link callback: Supabase redirects back to the app with
  // a session in the URL hash (#access_token=...) after the user clicks the link.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session) {
          setStatus('verifying')
          try {
            const meta = session.user?.user_metadata || {}
            const role = state?.role || savedDraft?.role || meta.role || 'freelancer'
            const fullName = state?.full_name || savedDraft?.full_name || meta.full_name || ''
            const phone = state?.phone || savedDraft?.phone || meta.phone || null
            const clientType = state?.client_type || savedDraft?.client_type || meta.client_type
            const orgName = state?.organization_name || savedDraft?.organization_name || meta.organization_name

            // Create profile rows in the database
            await completeRegistration({
              role,
              full_name: fullName,
              phone,
              ...(role === 'client' ? { client_type: clientType, organization_name: orgName } : {}),
            })
            await reloadUser()
            toast('Email verified successfully!')
            setStatus('done')
            nav(role === 'client' ? '/onboarding/client' : '/onboarding/freelancer')
          } catch (err) {
            setStatus('error')
            setErrorMsg(err.message || 'Verification failed. Please try again.')
          }
        }
      }
    )
    return () => subscription.unsubscribe()
  }, [nav, state, reloadUser, toast])

  return (
    <div className="space-y-6 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-pale text-brand">
        <MailCheck className="h-7 w-7" />
      </span>

      <div>
        <h1 className="text-2xl font-extrabold">Check your email</h1>
        <p className="mt-2 text-sm text-muted">
          We sent a verification link to{' '}
          <strong className="text-navy">{effectiveEmail || 'your email'}</strong>.
        </p>
      </div>

      {status === 'waiting' && (
        <div className="rounded-lg border border-line bg-page p-4 text-sm text-muted">
          <p className="font-semibold text-navy">What to do:</p>
          <ol className="mt-2 space-y-1 text-left list-decimal pl-4">
            <li>Open your email inbox</li>
            <li>Find the email from <strong>Supabase</strong> or <strong>CUI Freelance</strong></li>
            <li>Click the <strong>"Confirm your email"</strong> link</li>
            <li>You'll be automatically redirected back here</li>
          </ol>
        </div>
      )}

      {status === 'verifying' && (
        <div className="rounded-lg border border-brand/30 bg-brand-pale p-4 text-sm text-brand font-semibold">
          Verifying your email…
        </div>
      )}

      {status === 'error' && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-bad">
          {errorMsg}
          <br />
          <button
            className="mt-2 font-semibold underline"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      )}

      <p className="text-xs text-muted">
        Didn't receive the email? Check your spam folder.
      </p>

      <p className="text-sm">
        <Link to="/role" className="text-muted hover:underline">
          Use a different account
        </Link>
      </p>
    </div>
  )
}
