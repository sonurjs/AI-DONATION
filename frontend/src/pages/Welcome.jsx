import { Link } from "react-router-dom";

function Welcome() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f8fafc]">
      {/* LEFT SIDE: Portals Login & Registration */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-10 lg:p-14 bg-white relative z-10">
        <div className="w-full max-w-xl space-y-6 animate-fadeIn">
          {/* Logo / Header */}
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-[#1b263b] mb-4">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>AI Donation Management System</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-[#1b263b] tracking-tight">
              DonateBridge
            </h1>
            <p className="mt-2 text-slate-500 text-xs sm:text-sm font-medium leading-relaxed">
              Connecting donors with verified NGOs through automated AI matching and transparent humanitarian logistics.
            </p>
          </div>

          {/* Donor and NGO Cards/Buttons */}
          <div className="grid gap-4 sm:grid-cols-2 pt-2">
            {/* Donor Option */}
            <div className="group rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/80 p-5 flex flex-col justify-between hover:shadow-xl hover:border-slate-300 transition-all duration-300">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1b263b] text-white text-lg shadow-sm">
                    🎁
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                    For Donors
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[#1b263b]">Donor Portal</h3>
                <p className="mt-1.5 text-xs text-slate-500 font-medium leading-relaxed">
                  Contribute books, clothing, and food using AI voice or image upload and track live pickups.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/login?role=donor"
                  className="block w-full rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white py-2.5 text-xs font-bold shadow-sm transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Login as Donor →
                </Link>
                <Link
                  to="/register?role=donor"
                  className="block w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-2.5 text-xs font-bold transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Register Donor
                </Link>
              </div>
            </div>

            {/* NGO Option */}
            <div className="group rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/80 p-5 flex flex-col justify-between hover:shadow-xl hover:border-amber-200 transition-all duration-300">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e2b96f] text-[#1b263b] text-lg shadow-sm font-bold">
                    🏫
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-md">
                    Verified NGOs
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[#1b263b]">NGO Portal</h3>
                <p className="mt-1.5 text-xs text-slate-500 font-medium leading-relaxed">
                  Post resource requirements, get automated match recommendations, and fulfill community needs.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/login?role=ngo"
                  className="block w-full rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] py-2.5 text-xs font-black shadow-sm transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Login as NGO →
                </Link>
                <Link
                  to="/register?role=ngo"
                  className="block w-full rounded-xl border border-[#e2b96f]/60 bg-white hover:bg-[#e2b96f]/10 text-[#1b263b] py-2.5 text-xs font-bold transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Register Organization
                </Link>
              </div>
            </div>
          </div>

          {/* Footer Navigation */}
          <div className="flex flex-col sm:flex-row items-center justify-between pt-4 text-xs font-semibold text-slate-400 border-t border-slate-100 gap-2">
            <span>© 2026 DonateBridge Platform</span>
            <Link
              to="/login?role=admin"
              className="text-slate-600 hover:text-[#1b263b] hover:underline font-bold transition cursor-pointer flex items-center gap-1"
            >
              <span>⚙️</span> System Admin Portal
            </Link>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Professional AI Showcase Panel */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-[#0c1322] via-[#162238] to-[#0f1a2e] relative flex-col justify-between p-12 xl:p-16 select-none border-l border-white/10 overflow-hidden text-white">
        {/* Subtle Ambient Glows */}
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#e2b96f]/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        {/* Top Header Section */}
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-extrabold uppercase tracking-widest text-[#e2b96f]">
            <span>⚡ AI-Powered Allocation</span>
          </div>
          <h2 className="text-3xl xl:text-4xl font-black tracking-tight leading-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
            Intelligent Resource Matching &amp; Logistics
          </h2>
          <p className="text-xs xl:text-sm text-slate-350 font-normal leading-relaxed max-w-lg">
            Empowering donors and verified social partners with real-time AI matching, computer vision detection, and zero-waste resource routing.
          </p>
        </div>

        {/* Middle Interactive Simulation Card */}
        <div className="relative z-10 my-6 space-y-3">
          {/* Glass Card: Live Matching Showcase */}
          <div className="rounded-2xl border border-white/15 bg-white/[0.04] backdrop-blur-xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                  Live Match Engine
                </span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 bg-white/10 px-2 py-0.5 rounded-md">
                Proximity Optimized
              </span>
            </div>

            {/* Match Pipeline Visual */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              {/* Donor Item Box */}
              <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3 text-left">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Donation Intake</div>
                <div className="text-xs font-black text-white mt-1 truncate">📦 30x Educational Books</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Voice &amp; AI Verified</div>
              </div>

              {/* Match Indicator */}
              <div className="flex flex-col items-center justify-center">
                <span className="text-[10px] font-black text-[#e2b96f] bg-[#e2b96f]/15 border border-[#e2b96f]/30 px-2 py-0.5 rounded-full">
                  98.4%
                </span>
                <span className="text-slate-400 text-xs mt-0.5">➔</span>
              </div>

              {/* NGO Need Box */}
              <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3 text-left">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Target Need</div>
                <div className="text-xs font-black text-amber-300 mt-1 truncate">🏫 Asha Learning Center</div>
                <div className="text-[10px] text-emerald-400 mt-0.5">2.4 km · Matched</div>
              </div>
            </div>

            {/* Status Footer */}
            <div className="flex items-center justify-between text-[11px] pt-1 text-slate-350">
              <span className="flex items-center gap-1.5">
                <span className="text-emerald-400 font-bold">✓</span> Automated Pickup Coordinated
              </span>
              <span className="text-[10px] text-slate-400 font-mono">ID: #DN-1042</span>
            </div>
          </div>

          {/* Feature Badges Pill Row */}
          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="text-base mb-1">🎙️</div>
              <div className="text-white font-extrabold text-[11px]">Voice Intake</div>
              <div className="text-[9px] text-slate-400 font-normal">Speech to Item</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="text-base mb-1">🔍</div>
              <div className="text-white font-extrabold text-[11px]">AI Vision</div>
              <div className="text-[9px] text-slate-400 font-normal">Auto Detection</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
              <div className="text-base mb-1">🛡️</div>
              <div className="text-white font-extrabold text-[11px]">Verified NGOs</div>
              <div className="text-[9px] text-slate-400 font-normal">Cert Validated</div>
            </div>
          </div>
        </div>

        {/* Bottom Platform Metrics Bar */}
        <div className="relative z-10 grid grid-cols-3 gap-4 pt-4 border-t border-white/10">
          <div>
            <div className="text-2xl font-black text-white">98.4%</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              Match Precision
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-[#e2b96f]">100%</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              Verified Partners
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-emerald-400">Zero</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              Resource Waste
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Welcome;
