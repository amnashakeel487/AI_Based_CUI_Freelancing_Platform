/**
 * Client Authentication Selection — /client/auth
 *
 * Presents two options to a returning or new client:
 *   A) Create a new account  →  /register/client  (existing 3-step form)
 *   B) Login as client       →  /login            (existing shared login; routes by role)
 *
 * Preserves all existing registration/login logic — no duplication.
 */
import { Link } from 'react-router-dom'
import { ArrowLeft, Briefcase, LogIn, ShieldCheck, Sparkles, UserPlus, Users } from 'lucide-react'
import { Button, Card, cn } from '../../components/ui'

const options = [
  {
    id: 'register',
    icon: UserPlus,
    tone: 'brand',          // blue card accent
    heading: 'Create Client Account',
    desc: 'New to CUI Freelance? Create your client account to post projects, discover talented freelancers, and manage your work.',
    benefits: [
      'Post project requirements in minutes',
      'Discover skilled COMSATS talent',
      'Track proposals and project progress',
    ],
    cta: 'Create Client Account',
    to: '/register/client',
  },
  {
    id: 'login',
    icon: LogIn,
    tone: 'navy',           // navy card accent
    heading: 'Sign In as Client',
    desc: 'Already have an account? Sign in to manage your projects, review proposals, and communicate with freelancers.',
    benefits: [
      'Access your active projects',
      'Review and respond to proposals',
      'Collaborate with your freelancers',
    ],
    cta: 'Login as Client',
    to: '/login',
  },
]

export default function ClientAuth() {
  return (
    <div className="w-full py-6">
      {/* Back link */}
      <Link to="/role"
        className="mb-8 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to role selection
      </Link>

      {/* Header */}
      <div className="mb-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand-pale px-3 py-1 text-xs font-semibold text-brand">
          <ShieldCheck className="h-3.5 w-3.5" /> COMSATS community platform
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy">Welcome to CUI Freelance</h1>
        <p className="mx-auto mt-2 max-w-md text-muted">
          As a client you can post projects, receive proposals from verified COMSATS students, and manage your
          work end-to-end — all inside a single platform built for the university community.
        </p>
      </div>

      {/* Option cards */}
      <div className="grid gap-6 md:grid-cols-2">
        {options.map((opt) => {
          const Icon = opt.icon
          const isBrand = opt.tone === 'brand'
          return (
            <Card key={opt.id} className={cn(
              'flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg',
            )}>
              {/* Card header accent bar */}
              <div className={cn(
                'flex items-center gap-3 p-6 pb-5',
                isBrand ? 'bg-brand' : 'bg-navy'
              )}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-5 w-5 text-white" />
                </span>
                <h2 className="text-lg font-extrabold text-white">{opt.heading}</h2>
              </div>

              {/* Card body */}
              <div className="flex flex-1 flex-col p-6">
                <p className="text-sm text-muted">{opt.desc}</p>

                <ul className="my-5 flex-1 space-y-2.5">
                  {opt.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-navy">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                      {b}
                    </li>
                  ))}
                </ul>

                <Button
                  to={opt.to}
                  size="lg"
                  variant={isBrand ? 'primary' : 'navy'}
                  className="w-full"
                >
                  {opt.cta}
                </Button>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Footer note */}
      <p className="mt-8 text-center text-sm text-muted">
        Looking to freelance instead?{' '}
        <Link to="/register/freelancer" className="font-semibold text-brand hover:underline">
          Join as a freelancer
        </Link>
      </p>
    </div>
  )
}
