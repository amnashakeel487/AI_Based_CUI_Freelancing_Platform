import { BadgeCheck, Bot, Briefcase, Building2, ChevronRight, FileSearch, FolderKanban,
         LineChart, Lock, Megaphone, MessageSquare, PenTool, Search, ShieldCheck,
         Sparkles, Star, Target, TrendingUp, UserCheck, Users, Wrench, Zap } from 'lucide-react'
import { Badge, Button, Card, cn } from '../../components/ui'

/* ── Demo project cards (clearly labeled demo) ─────────────────────────────── */
const demoProjects = [
  { title: 'Society Event Registration Website', category: 'Web Development', skills: ['React', 'Tailwind CSS', 'Supabase'], budget: 'PKR 25,000 – 35,000', desc: 'A registration and ticketing site for a campus society event with QR check-in.' },
  { title: 'Mobile App UI/UX Design', category: 'Design', skills: ['Figma', 'Prototyping', 'UI Design'], budget: 'PKR 15,000 – 20,000', desc: 'Redesign the student portal app experience with a modern, accessible interface.' },
  { title: 'ML-Based Sentiment Analysis Tool', category: 'AI & Data', skills: ['Python', 'ML', 'NLP'], budget: 'PKR 40,000 – 60,000', desc: 'Analyze campus survey feedback and visualize sentiment trends for administrators.' },
  { title: 'Campus Brand Promo Video', category: 'Media', skills: ['Video Editing', 'Motion Graphics'], budget: 'PKR 12,000 – 18,000', desc: 'A 60-second promotional video for a university tech society.' },
]

const heroRecs = [
  ['Society event registration website', 92, ['React', 'Tailwind', 'Supabase']],
  ['ML sentiment analysis dashboard', 87, ['Python', 'ML', 'Charts']],
  ['Campus app UI redesign', 81, ['Figma', 'Design']],
]

/* ── Section shell ──────────────────────────────────────────────────────────── */
const Section = ({ id, title, sub, children, dark, tint, center }) => (
  <section id={id} className={cn('scroll-mt-16 py-16 sm:py-20', tint && 'bg-page', dark && 'bg-navy text-white')}>
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className={cn('mb-10 max-w-2xl', center && 'mx-auto text-center')}>
        <h2 className={cn('text-3xl font-extrabold tracking-tight', dark ? 'text-white' : 'text-navy')}>{title}</h2>
        {sub && <p className={cn('mt-3', dark ? 'text-slate-300' : 'text-muted')}>{sub}</p>}
      </div>
      {children}
    </div>
  </section>
)

const Step = ({ icon: Icon, n, t, d, dark }) => (
  <div className={cn('relative rounded-xl border p-5', dark ? 'border-white/10 bg-white/5' : 'border-line bg-white shadow-card')}>
    <div className="flex items-center justify-between">
      <span className={cn('flex h-10 w-10 items-center justify-center rounded-lg', dark ? 'bg-brand text-white' : 'bg-brand-pale text-brand')}>
        <Icon className="h-5 w-5" />
      </span>
      <span className={cn('text-3xl font-extrabold', dark ? 'text-white/15' : 'text-brand-pale')}>{n}</span>
    </div>
    <h3 className={cn('mt-3 font-bold', dark ? 'text-white' : 'text-navy')}>{t}</h3>
    <p className={cn('mt-1 text-sm', dark ? 'text-slate-300' : 'text-muted')}>{d}</p>
  </div>
)

/* ── Page ───────────────────────────────────────────────────────────────────── */
export default function Landing() {
  return (
    <>
      {/* ═══ HERO ═══════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-[#0E2A50] text-white">
        {/* subtle grid pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            WebkitMaskImage: 'radial-gradient(ellipse at 70% 40%, #000 0%, transparent 70%)',
            maskImage: 'radial-gradient(ellipse at 70% 40%, #000 0%, transparent 70%)',
          }}
        />
        {/* decorative glows */}
        <div aria-hidden="true" className="pointer-events-none absolute -top-[120px] -right-[140px] h-[640px] w-[640px] rounded-full bg-[#1560E6] opacity-30 blur-[120px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-[200px] -left-[120px] h-[480px] w-[480px] rounded-full bg-[#1560E6] opacity-[0.16] blur-[110px]" />

        <div className="relative z-10 mx-auto grid max-w-[1240px] items-center gap-10 lg:gap-14 px-4 sm:px-8 min-h-[calc(100svh-72px)] py-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:py-12">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.16] bg-white/[0.08] px-3.5 py-1.5 text-[13px] font-semibold text-[#D5E4FF]">
              <ShieldCheck className="h-4 w-4 text-[#7DB2FF]" aria-hidden="true" />
              Built for the COMSATS community
            </span>
            <h1 className="mt-6 text-[40px] sm:text-[54px] xl:text-[62px] font-extrabold leading-[1.05] tracking-[-0.035em] text-white">
              Turn Your Skills Into{' '}
              <span className="bg-gradient-to-r from-[#5AA2FF] to-[#2F7BFF] bg-clip-text text-transparent">
                Real Opportunities
              </span>
            </h1>
            <p className="mt-5 max-w-[540px] text-[16.5px] sm:text-[18px] leading-[1.65] text-[#B9C8E0]">
              Connect with talented COMSATS students, discover exciting projects, and grow your
              professional journey with an AI-powered freelancing platform built for collaboration and success.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Button
                size="lg"
                to="/register/freelancer"
                className="h-[52px] rounded-[14px] bg-[#1560E6] px-7 text-[15.5px] font-bold shadow-[0_14px_28px_-8px_rgba(21,96,230,0.7)] hover:bg-[#2A72F0]"
              >
                Join as a Freelancer<ArrowRightInline />
              </Button>
              <Button
                size="lg"
                variant="outline-white"
                to="/role"
                className="h-[52px] rounded-[14px] border-[1.5px] border-white/[0.28] bg-white/[0.06] px-7 text-[15.5px] font-bold hover:bg-white/[0.14]"
              >
                Explore Projects
              </Button>
            </div>
            <p className="mt-6 text-[14.5px] text-[#A9BAD6]">
              Looking to hire?{' '}
              <a
                href="#clients"
                onClick={(e) => { e.preventDefault(); document.getElementById('clients')?.scrollIntoView({ behavior: 'smooth' }) }}
                className="font-bold text-[#6FB0FF] hover:underline"
              >
                Find skilled freelancers →
              </a>
            </p>
          </div>

          {/* Layered product preview */}
          <div className="relative mx-auto w-full max-w-[520px] py-6 lg:pl-5 animate-rise">
            <div className="absolute right-1 lg:-right-3.5 top-0 z-10 flex items-center gap-2 rotate-[3deg] rounded-[14px] bg-white px-4 py-2.5 text-[13.5px] font-bold text-[#0B2347] shadow-[0_18px_36px_-12px_rgba(0,0,0,0.5)]">
              <Sparkles className="h-4 w-4 text-[#1560E6]" aria-hidden="true" />
              92% skill match
            </div>

            <div className="rounded-[26px] bg-white p-5 sm:p-6 text-[#0B2347] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] lg:rotate-[1.2deg]">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-[16.5px] font-extrabold tracking-[-0.01em] text-[#0B2347]">AI Recommended for you</p>
                <span className="rounded-full bg-[#EAF1FF] px-3 py-1 text-[12px] font-bold text-[#1560E6]">
                  Preview
                </span>
              </div>

              <div className="space-y-3">
                {heroRecs.map(([t, m, sk], i) => (
                  <div
                    key={t}
                    className={cn(
                      'flex items-center justify-between gap-3.5 rounded-[16px] border px-4 py-3.5',
                      i === 0
                        ? 'border-[1.5px] border-[#1560E6] bg-[#F3F7FF] shadow-[0_0_0_4px_rgba(21,96,230,0.10)]'
                        : 'border-[#E3EAF4] bg-white'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-[#0B2347] leading-snug">{t}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {sk.map((s) => (
                          <span key={s} className="rounded-[8px] bg-[#EAF1FF] px-2.5 py-0.5 text-[12px] font-semibold text-[#1560E6]">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div
                      className="flex h-[50px] w-[50px] flex-none items-center justify-center rounded-full"
                      style={{ background: `conic-gradient(#1560E6 ${m}%, #E3EAF4 0)` }}
                    >
                      <span className="flex h-[38px] w-[38px] items-center justify-center rounded-full bg-white text-[13px] font-extrabold text-[#0E2A50]">
                        {m}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                {[['Open projects', '12+'], ['Skills catalog', '40+'], ['Categories', '6']].map(([l, v]) => (
                  <div key={l} className="rounded-[14px] bg-[#F4F7FB] py-3 px-2">
                    <p className="text-[20px] font-extrabold text-[#0E2A50] leading-tight">{v}</p>
                    <p className="mt-0.5 text-[12px] text-[#5B6B82]">{l}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="absolute bottom-0 left-1 lg:-left-4 z-10 rounded-[14px] border border-white/[0.22] bg-[#0A2144] px-4 py-3 text-white shadow-[0_18px_36px_-12px_rgba(0,0,0,0.6)]">
              <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#9FB4D6] mb-0.5">
                Proposal drafted by AI
              </p>
              <p className="text-[14.5px] font-extrabold flex items-center gap-2">
                Ready in 12 seconds <span className="text-[#4ADE9A]">✓</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ HIGHLIGHTS ═════════════════════════════════════ */}
      <Section id="highlights" tint center title="A smarter way to freelance on campus"
        sub="Everything you need to find work, deliver it well, and grow your reputation.">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Sparkles, 'AI-Powered Recommendations', 'Projects matched to your skills, proficiency and goals.'],
            [ShieldCheck, 'Verified University Community', 'Accounts tied to the COMSATS email ecosystem.'],
            [Target, 'Skill-Based Opportunities', 'Discover work that fits what you actually do best.'],
            [Lock, 'Secure Project Collaboration', 'Structured milestones, submissions and feedback.'],
          ].map(([Icon, t, d]) => (
            <Card key={t} className="p-6 text-center transition-shadow hover:shadow-md">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-pale text-brand">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="font-bold text-navy">{t}</h3>
              <p className="mt-1.5 text-sm text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </Section>

      {/* ═══ HOW IT WORKS ══════════════════════════════════ */}
      <Section id="how" title="How It Works" sub="Two clear paths — one professional platform.">
        <div className="space-y-12">
          <div>
            <h3 className="mb-4 flex items-center gap-2 font-bold text-brand"><Wrench className="h-4 w-4" />For Freelancers</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Step icon={Users} n="1" t="Create Your Profile" d="Register with your COMSATS email and complete onboarding." />
              <Step icon={FolderKanban} n="2" t="Showcase Your Skills" d="Add skills, proficiency levels and portfolio work." />
              <Step icon={FileSearch} n="3" t="Discover & Apply" d="Get AI-matched projects and submit tailored proposals." />
              <Step icon={TrendingUp} n="4" t="Build Reputation" d="Deliver, get reviewed, and grow your rating." />
            </div>
          </div>
          <div>
            <h3 className="mb-4 flex items-center gap-2 font-bold text-navy"><Building2 className="h-4 w-4" />For Clients</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Step icon={UserCheck} n="1" t="Create an Account" d="Register as a client and post your requirements." />
              <Step icon={Megaphone} n="2" t="Post Your Project" d="Define scope, skills, budget and deadline." />
              <Step icon={Search} n="3" t="Discover & Hire" d="Review proposals from skilled university talent." />
              <Step icon={LineChart} n="4" t="Track & Review" d="Follow milestones and approve completed work." />
            </div>
          </div>
        </div>
      </Section>

      {/* ═══ EXPLORE OPPORTUNITIES ═════════════════════════ */}
      <Section id="projects" tint title="Explore Opportunities"
        sub="A sample of the kind of projects posted on the platform.">
        <div className="mb-4"><Badge tone="warning">Demo content — sample projects, not live listings</Badge></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {demoProjects.map((p) => (
            <Card key={p.title} className="flex flex-col p-5 transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between">
                <Badge tone="blue">{p.category}</Badge>
                <span className="text-xs text-muted">Fixed price</span>
              </div>
              <h3 className="mt-3 font-bold text-navy">{p.title}</h3>
              <p className="mt-1.5 flex-1 text-sm text-muted">{p.desc}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {p.skills.map((s) => <span key={s} className="rounded-md bg-brand-pale px-1.5 py-0.5 text-[11px] font-medium text-brand">{s}</span>)}
              </div>
              <p className="mt-3 text-sm font-extrabold text-navy">{p.budget}</p>
              <Button variant="outline" size="sm" to="/login" className="mt-4">View Project</Button>
            </Card>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Button size="lg" to="/login">Sign in to browse live projects</Button>
          <p className="mt-2 text-xs text-muted">Live project listings are available inside the freelancer dashboard.</p>
        </div>
      </Section>

      {/* ═══ AI FEATURES (dark) ════════════════════════════ */}
      <Section id="ai" dark
        title={<>AI-Powered <span className="text-brand">Intelligence</span></>}
        sub="An AI workspace that helps you find relevant work and present your best self — matched to your profile, skills and history.">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [Sparkles, 'Smart Project Recommendations', 'Every open project is scored against your skill set and proficiency so the best fits surface first.'],
            [PenTool, 'AI Proposal Generator', 'Draft a tailored proposal from your profile and the project requirements in seconds.'],
            [UserCheck, 'Profile Optimization', 'Suggestions that turn a basic profile into one clients trust.'],
            [Zap, 'Skill Gap Analysis', 'See which skills would unlock more matching projects and close the gap.'],
            [FileSearch, 'Requirement Analysis', 'Project requirements are broken down into clear, comparable skill signals.'],
            [MessageSquare, 'Smart Assistance', 'Guided messaging and structured updates keep collaboration professional.'],
          ].map(([Icon, t, d]) => (
            <div key={t} className="rounded-xl border border-white/10 bg-white/5 p-6 transition-colors hover:border-brand/50">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-white"><Icon className="h-5 w-5" /></span>
              <h3 className="font-bold text-white">{t}</h3>
              <p className="mt-1.5 text-sm text-slate-300">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-slate-400">
          AI assistance is being introduced progressively — recommendations are live today; other tools are available as guided previews.
        </p>
      </Section>

      {/* ═══ FREELANCER & CLIENT SPLIT ═════════════════════ */}
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2">
        {/* Freelancers */}
        <section id="freelancers" className="scroll-mt-16 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="bg-navy p-6 text-white">
            <Wrench className="h-7 w-7 text-brand" />
            <h3 className="mt-2 text-xl font-extrabold">For Freelancers</h3>
            <p className="mt-1 text-sm text-slate-300">Your campus-to-career launchpad.</p>
          </div>
          <ul className="space-y-3 p-6">
            {['Showcase skills and a verified portfolio', 'Find projects matched to your strengths',
              'Generate better proposals with AI help', 'Manage projects and earnings in one place',
              'Build a professional reputation with reviews'].map((i) => (
              <li key={i} className="flex gap-2.5 text-sm text-navy"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{i}</li>
            ))}
          </ul>
          <div className="px-6 pb-6"><Button className="w-full" to="/register/freelancer">Join as a Freelancer</Button></div>
        </section>

        {/* Clients */}
        <section id="clients" className="scroll-mt-16 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="bg-brand p-6 text-white">
            <Briefcase className="h-7 w-7" />
            <h3 className="mt-2 text-xl font-extrabold">For Clients</h3>
            <p className="mt-1 text-sm text-blue-100">Skilled university talent, on demand.</p>
          </div>
          <ul className="space-y-3 p-6">
            {['Post structured project requirements', 'Discover skilled COMSATS talent',
              'Review and compare proposals', 'Track project progress and milestones',
              'Collaborate and give structured feedback'].map((i) => (
              <li key={i} className="flex gap-2.5 text-sm text-navy"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{i}</li>
            ))}
          </ul>
          <div className="px-6 pb-6"><Button variant="navy" className="w-full" to="/register/client">Hire Talent</Button></div>
        </section>
      </div>

      {/* ═══ WHY CHOOSE ════════════════════════════════════ */}
      <Section id="about" tint title="Why Choose Our Platform?"
        sub="A purpose-built ecosystem — not a generic marketplace.">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [ShieldCheck, 'Built for the COMSATS community', 'A trusted space where every participant belongs to the university ecosystem.'],
            [Bot, 'AI-assisted freelancing', 'Recommendations and assistance woven through discovery, proposals and delivery.'],
            [Target, 'Skill-based discovery', 'Matching driven by demonstrable skills, not just keywords.'],
            [FolderKanban, 'Professional profiles & portfolios', 'Structured profiles that show real, verifiable work.'],
            [MessageSquare, 'Integrated communication', 'Project conversations, updates and files in one place.'],
            [Star, 'Transparent feedback & ratings', 'Reputation earned through completed, reviewed work.'],
          ].map(([Icon, t, d]) => (
            <Card key={t} className="p-6">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-brand-pale text-brand"><Icon className="h-5 w-5" /></span>
              <h3 className="font-bold text-navy">{t}</h3>
              <p className="mt-1.5 text-sm text-muted">{d}</p>
            </Card>
          ))}
        </div>
      </Section>

      {/* ═══ FINAL CTA ═════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-navy py-20 text-center text-white">
        <div aria-hidden className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-brand/20 blur-3xl" />
        <div aria-hidden className="absolute -right-20 bottom-10 h-64 w-64 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative mx-auto max-w-2xl px-4">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Your Next Opportunity Starts Here</h2>
          <p className="mt-4 text-slate-300">
            Whether you're ready to showcase your talent or looking for the right person for your project,
            start building something meaningful with us.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" to="/role">Get Started</Button>
            <Button size="lg" variant="outline-white" to="/login">Explore the Platform</Button>
          </div>
        </div>
      </section>
    </>
  )
}

const ArrowRightInline = () => <ChevronRight className="ml-1 h-4 w-4" />
