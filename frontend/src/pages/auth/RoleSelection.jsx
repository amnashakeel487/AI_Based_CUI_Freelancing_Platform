import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Briefcase, Check, Code2, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { cn } from '../../components/ui'

const roles = [
  {
    id: 'freelancer',
    icon: Code2,
    iconBg: 'bg-[#1560E6]',
    title: "I'm a Freelancer",
    to: '/register/freelancer',
    desc: 'Showcase your skills, discover suitable projects, submit proposals, and grow your professional reputation.',
    items: [
      'Profile and portfolio',
      'AI-matched projects',
      'Proposals and tracking',
    ],
  },
  {
    id: 'client',
    icon: Briefcase,
    iconBg: 'bg-[#0E2A50]',
    title: "I'm a Client",
    to: '/register/client',
    desc: 'Publish your project requirements, discover suitable freelancers, hire talent, and manage project progress.',
    items: [
      'Post requirements',
      'Find the right fit',
      'Progress and feedback',
    ],
  },
]

export default function RoleSelection() {
  const nav = useNavigate()

  return (
    <div className="font-sans grid grid-cols-1 min-[901px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] min-h-screen min-[901px]:h-screen min-[901px]:overflow-hidden bg-[#F4F7FB] text-[#0B2347]">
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
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[#1560E6] hover:text-[#0E47B0] font-semibold text-[14.5px] no-underline min-h-[36px] transition-colors"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Back to home
          </Link>

          <div className="flex items-center gap-2.5 text-[12.5px] font-semibold text-[#5B6B82]">
            <span>Step 1 of 2</span>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-1.5 w-6 rounded-full bg-[#1560E6]" />
              <span className="h-1.5 w-6 rounded-full bg-[#D5DFEE]" />
            </div>
          </div>
        </div>

        {/* Centered Role Selection Content */}
        <div className="flex-1 flex items-center justify-center py-2">
          <div className="w-full max-w-[540px]">
            <p className="m-0 mb-1 text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#1560E6]">
              GET STARTED
            </p>
            <h2 className="m-0 mb-1.5 text-[28px] min-[901px]:text-[32px] font-extrabold tracking-[-0.025em] text-[#0B2347] leading-tight">
              Choose your role
            </h2>
            <p className="m-0 mb-5 text-[14.5px] leading-[1.5] text-[#5B6B82] max-w-[440px]">
              Pick how you want to use CUI Freelance. You can read about each option before continuing.
            </p>

            {/* Stacked Role Cards */}
            <div className="flex flex-col gap-3.5">
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => nav(r.to)}
                  className="group w-full text-left flex items-center gap-4 rounded-[18px] border border-[#E3EAF4] bg-white p-4 sm:p-5 shadow-[0_12px_32px_-12px_rgba(14,42,80,0.12),0_2px_6px_rgba(14,42,80,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1560E6]/45 hover:shadow-[0_20px_44px_-16px_rgba(21,96,230,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1560E6] cursor-pointer"
                >
                  {/* Icon */}
                  <span
                    className={cn(
                      'flex-none flex h-12 w-12 items-center justify-center rounded-[14px] text-white shadow-sm',
                      r.iconBg
                    )}
                  >
                    <r.icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                  </span>

                  {/* Body */}
                  <div className="min-w-0 flex-1">
                    <h3 className="m-0 text-[17px] sm:text-[18px] font-extrabold tracking-[-0.015em] text-[#0B2347]">
                      {r.title}
                    </h3>
                    <p className="mt-1 mb-2.5 text-[13px] leading-[1.45] text-[#5B6B82]">
                      {r.desc}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {r.items.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FB] border border-[#E3EAF4] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#41536E]"
                        >
                          <Check className="h-3 w-3 text-[#10B981] shrink-0" strokeWidth={2.5} aria-hidden="true" />
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Right Arrow */}
                  <span
                    aria-hidden="true"
                    className="flex-none flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F7FB] text-[#1560E6] transition-colors group-hover:bg-[#EEF4FF] group-hover:translate-x-0.5"
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-5 mb-0 text-[13.5px] text-[#5B6B82]">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[#1560E6] no-underline hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
