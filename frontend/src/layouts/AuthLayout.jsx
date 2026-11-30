import { Link, Outlet } from 'react-router-dom'
import { ArrowLeft, ShieldCheck, Sparkles, Users } from 'lucide-react'

export default function AuthLayout({ wide }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] bg-[#F4F7FB]">
      <aside className="relative hidden overflow-hidden bg-[#0E2A50] px-12 py-8 text-white lg:flex lg:flex-col lg:justify-between">
        {/* Background Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[160px] -right-[180px] h-[520px] w-[520px] rounded-full bg-[#1560E6] opacity-[0.22] blur-[90px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[160px] -left-[140px] h-[420px] w-[420px] rounded-full bg-[#1560E6] opacity-[0.14] blur-[90px]"
        />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3 text-[20px] font-extrabold tracking-[-0.02em]">
          <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-[#1560E6] text-[15px] font-extrabold shadow-[0_8px_20px_rgba(21,96,230,0.45)]">
            CF
          </div>
          CUI Freelance
        </div>

        {/* Hero & Feature Cards */}
        <div className="relative z-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.08] px-[12px] py-[5px] text-[12.5px] font-semibold text-[#CFE0FF]">
            <span className="h-2 w-2 rounded-full bg-[#4FA0FF]" />
            Built for the CUI community
          </div>

          <h2 className="m-0 mb-3.5 max-w-[500px] text-[42px] xl:text-[48px] font-extrabold leading-[1.08] tracking-[-0.03em]">
            Real projects for the <span className="text-[#5AA2FF]">CUI community.</span>
          </h2>

          <p className="m-0 mb-6 max-w-[460px] text-[15.5px] leading-[1.55] text-[#B9C8E0]">
            Connect with talented students and trusted clients from your own university, and turn your skills into real experience.
          </p>

          <div className="flex max-w-[460px] flex-col gap-2.5">
            <div className="flex items-center gap-3.5 rounded-[14px] border border-white/[0.10] bg-white/[0.06] px-4 py-3">
              <div className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] bg-[#1560E6]/[0.28]">
                <Users size={20} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[14.5px] font-bold">Your own university network</b>
                <small className="text-[12.5px] text-[#A9BAD6]">Freelancers and clients from CUI</small>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[14px] border border-white/[0.10] bg-white/[0.06] px-4 py-3">
              <div className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] bg-[#1560E6]/[0.28]">
                <Sparkles size={20} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[14.5px] font-bold">Smart matching</b>
                <small className="text-[12.5px] text-[#A9BAD6]">Based on skills and project needs</small>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-[14px] border border-white/[0.10] bg-white/[0.06] px-4 py-3">
              <div className="flex h-9 w-9 flex-none items-center justify-center rounded-[10px] bg-[#1560E6]/[0.28]">
                <ShieldCheck size={20} color="#7DB2FF" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div>
                <b className="block text-[14.5px] font-bold">Verified members only</b>
                <small className="text-[12.5px] text-[#A9BAD6]">COMSATS email required to join</small>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[12.5px] text-[#8FA3C4]">© CUI Freelance prototype</p>
      </aside>

      <main className="flex flex-col px-4 py-8 sm:px-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-1 self-start text-sm font-medium text-brand hover:underline">
          <ArrowLeft className="h-4 w-4" />Back to home
        </Link>
        <div className={`m-auto w-full ${wide ? 'max-w-4xl' : 'max-w-md'}`}><Outlet /></div>
      </main>
    </div>
  )
}
