import { useState } from 'react'
import { CheckCircle, AlertCircle, UserCheck, Mail, Shield } from 'lucide-react'
import { Button, cn } from '../../components/ui'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

export default function AdminApproval() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!email.trim()) {
      setError('Please enter an email address')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch(
        `${API_URL}/auth/dev/approve-user?email=${encodeURIComponent(email.trim())}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      const data = await response.json()

      if (response.ok) {
        setResult({
          success: true,
          message: 'User approved successfully!',
          details: data,
        })
        setEmail('') // Clear form on success
      } else {
        setError(data.detail || 'Failed to approve user')
      }
    } catch (err) {
      setError('Could not connect to the server. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-purple-600 shadow-lg">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-navy">Admin User Approval</h1>
          <p className="mt-2 text-muted">
            Temporary approval interface for development phase
          </p>
        </div>

        {/* Warning Banner */}
        <div className="mx-auto mb-6 max-w-2xl rounded-xl border-2 border-yellow-200 bg-yellow-50 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-600" />
            <div>
              <h3 className="font-bold text-yellow-900">Development Only</h3>
              <p className="mt-1 text-sm text-yellow-800">
                This is a temporary approval interface for the demo phase. The full admin dashboard 
                with authentication and role-based access control will be built in the next development phase.
              </p>
            </div>
          </div>
        </div>

        {/* Main Card */}
        <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-8 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Input */}
            <div>
              <label htmlFor="email" className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy">
                <Mail className="h-4 w-4" />
                User Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@comsats.edu.pk"
                className={cn(
                  'h-12 w-full rounded-lg border bg-white px-4 text-sm text-navy placeholder:text-slate-400',
                  'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20',
                  error ? 'border-red-300' : 'border-line'
                )}
                disabled={loading}
              />
              {error && !result && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              size="lg"
              className="w-full"
              loading={loading}
              disabled={loading || !email.trim()}
            >
              <UserCheck className="h-5 w-5" />
              Approve User Account
            </Button>
          </form>

          {/* Success Result */}
          {result && result.success && (
            <div className="mt-6 animate-pop rounded-xl border-2 border-green-200 bg-green-50 p-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-bold text-green-900">{result.message}</h3>
                  <p className="text-sm text-green-700">The user can now log in and access their dashboard</p>
                </div>
              </div>
              
              {result.details && (
                <div className="space-y-2 rounded-lg bg-white/50 p-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted">Email:</span>
                    <span className="font-semibold text-navy">{result.details.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Role:</span>
                    <span className="font-semibold capitalize text-navy">{result.details.role}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">User ID:</span>
                    <span className="font-mono text-xs text-navy">{result.details.user_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Status:</span>
                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                      Approved
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-lg border border-green-200 bg-white p-4">
                <h4 className="mb-2 text-sm font-semibold text-green-900">Next Steps:</h4>
                <ol className="ml-4 list-decimal space-y-1 text-sm text-green-800">
                  <li>User should log out if currently logged in</li>
                  <li>Log back in with their credentials</li>
                  <li>They will now have full access to their dashboard</li>
                </ol>
              </div>
            </div>
          )}

          {/* Error Result */}
          {error && result && (
            <div className="mt-6 animate-pop rounded-xl border-2 border-red-200 bg-red-50 p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                <div>
                  <h3 className="font-bold text-red-900">Error</h3>
                  <p className="mt-1 text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Info Cards */}
        <div className="mx-auto mt-8 grid max-w-2xl gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
            <h3 className="mb-2 font-bold text-navy">About This Interface</h3>
            <p className="text-sm text-muted">
              This approval interface demonstrates the user approval workflow. The backend API validates 
              and updates user status in the database.
            </p>
          </div>
          <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
            <h3 className="mb-2 font-bold text-navy">Future Implementation</h3>
            <p className="text-sm text-muted">
              The full admin dashboard will include authentication, role-based access, bulk approvals, 
              user management, and comprehensive analytics.
            </p>
          </div>
        </div>

        {/* Footer Note */}
        <p className="mt-8 text-center text-xs text-muted">
          CUI Freelance Platform • Admin Tools • Development Phase
        </p>
      </div>
    </div>
  )
}
