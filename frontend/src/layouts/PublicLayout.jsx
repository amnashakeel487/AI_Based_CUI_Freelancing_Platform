import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Button, Logo, cn } from '../components/ui'

/** Smooth-scroll to a section id, or back to top. */
const scrollTo = (id) => {
  if (id === 'top') return window.scrollTo({ top: 0, behavior: 'smooth' })
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const sectionLinks = [
  { id: 'projects', label: 'Explore Projects' },
  { id: 'how',      label: 'How It Works' },
  { id: 'features', label: 'Features' },
  { id: 'about',    label: 'About Us' },
]

export default function PublicLayout() {
  const [open, setOpen] = useState(false)
  const [activeNav, setActiveNav] = useState('top')
  const close = () => setOpen(false)

  const handleNav = (id) => {
    setActiveNav(id)
    scrollTo(id)
  }

  return (
    <div className="min-h-screen bg-white">

      {/* ══════════════════════════════════════════════════════
          NAVBAR  — h-[72px] sticky dark navy matching hero
          ══════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 h-[72px] bg-[#0E2A50]/95 backdrop-blur-md border-b border-white/[0.08]">
        <div className="mx-auto flex h-full max-w-[1240px] items-center justify-between gap-6 px-4 sm:px-8">

          {/* Brand */}
          <button onClick={() => handleNav('top')} aria-label="Back to top" className="shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-brand">
            <Logo light />
          </button>

          {/* Desktop nav pill */}
          <nav aria-label="Primary" className="hidden items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.07] p-1.5 lg:flex">
            <button
              onClick={() => handleNav('top')}
              className={cn(
                'rounded-full px-4 py-1.5 text-[14px] font-semibold transition-all',
                activeNav === 'top' ? 'bg-white text-[#0E2A50] shadow-sm' : 'text-[#C5D4EC] hover:text-white'
              )}
            >
              Home
            </button>
            {sectionLinks.map((l) => (
              <button
                key={l.id}
                onClick={() => handleNav(l.id)}
                className={cn(
                  'rounded-full px-4 py-1.5 text-[14px] font-semibold transition-all',
                  activeNav === l.id ? 'bg-white text-[#0E2A50] shadow-sm' : 'text-[#C5D4EC] hover:text-white'
                )}
              >
                {l.label}
              </button>
            ))}
          </nav>

          {/* Desktop auth */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            <Link to="/login"
              className="rounded-lg px-4 py-2 text-[14.5px] font-bold text-white transition-colors hover:text-[#7DB2FF]">
              Login
            </Link>
            <Link
              to="/role"
              className="rounded-[12px] bg-[#1560E6] px-5 py-2.5 text-[14.5px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(21,96,230,0.6)] transition-colors hover:bg-[#2A72F0]"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors lg:hidden',
              open ? 'border-[#5AA2FF] bg-white/15 text-white' : 'border-white/20 text-white hover:bg-white/10'
            )}
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile slide-down panel */}
        <div
          id="mobile-nav"
          role="navigation"
          aria-label="Mobile navigation"
          className={cn(
            'overflow-hidden border-t border-white/10 bg-[#0E2A50] transition-[max-height,opacity] duration-200 lg:hidden',
            open ? 'max-h-[26rem] opacity-100' : 'max-h-0 opacity-0'
          )}
        >
          <div className="space-y-1 px-4 py-3">
            <button onClick={() => { close(); handleNav('top') }}
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-200 hover:bg-white/10 hover:text-white">
              Home
            </button>
            {sectionLinks.map((l) => (
              <button key={l.id} onClick={() => { close(); handleNav(l.id) }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-200 hover:bg-white/10 hover:text-white">
                {l.label}
              </button>
            ))}
            <div className="border-t border-white/10 pt-3 pb-1 flex gap-2">
              <Button variant="outline-white" to="/login" onClick={close} className="flex-1">Login</Button>
              <Button to="/role" onClick={close} className="flex-1">Get Started</Button>
            </div>
          </div>
        </div>
      </header>

      <Outlet />

      {/* ══════════════════════════════════════════════════════
          FOOTER
          ══════════════════════════════════════════════════════ */}
      <footer className="bg-navy text-slate-300">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed">
              An AI-powered freelancing platform for the COMSATS University Islamabad community —
              connecting talented students with meaningful projects.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><button onClick={() => scrollTo('how')} className="transition-colors hover:text-white">How It Works</button></li>
              <li><button onClick={() => scrollTo('features')} className="transition-colors hover:text-white">Features</button></li>
              <li><button onClick={() => scrollTo('projects')} className="transition-colors hover:text-white">Explore Projects</button></li>
              <li><button onClick={() => scrollTo('ai')} className="transition-colors hover:text-white">AI Workspace</button></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">For Freelancers</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/register/freelancer" className="transition-colors hover:text-white">Join as a Freelancer</Link></li>
              <li><Link to="/login" className="transition-colors hover:text-white">Login</Link></li>
              <li><button onClick={() => scrollTo('freelancers')} className="transition-colors hover:text-white">Freelancer Benefits</button></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-white">For Clients</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/register/client" className="transition-colors hover:text-white">Hire Talent</Link></li>
              <li><Link to="/login" className="transition-colors hover:text-white">Login</Link></li>
              <li><button onClick={() => scrollTo('clients')} className="transition-colors hover:text-white">Why Hire Here</button></li>
            </ul>
          </div>
        </div>

        <p className="border-t border-white/10 py-4 text-center text-xs">
          © {new Date().getFullYear()} CUI Freelance · Built for the COMSATS community
        </p>
      </footer>
    </div>
  )
}
