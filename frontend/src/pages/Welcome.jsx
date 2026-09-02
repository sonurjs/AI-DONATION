import { Link } from "react-router-dom";

function Welcome() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f8fafc] font-outfit overflow-x-hidden">
      {/* LEFT SIDE: Clean, Full-Width Spacious Portal Entry */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-8 sm:p-12 xl:p-16 2xl:p-20 bg-white relative z-10 shadow-[10px_0_40px_-15px_rgba(27,38,59,0.06)] min-h-screen">
        
        {/* Top Brand Bar */}
        <div className="flex items-center gap-4">
          <div className="h-13 w-13 rounded-2xl bg-[#1b263b] text-white flex items-center justify-center text-2xl shadow-lg shadow-[#1b263b]/15 shrink-0">
            🤝
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#1b263b] tracking-tight leading-none">
              DonateBridge
            </h1>
            <p className="text-xs text-slate-400 font-semibold tracking-[0.14em] uppercase mt-1">
              Intelligent Resource Distribution Platform
            </p>
          </div>
        </div>

        {/* Main Center Area: Fills Width & Height */}
        <div className="my-auto py-8 space-y-8 w-full max-w-2xl 2xl:max-w-3xl">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#b8862f] bg-[#e2b96f]/15 border border-[#e2b96f]/30 px-3.5 py-1.5 rounded-full uppercase tracking-wider mb-3.5">
              ✨ Give something. Change everything.
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.12]">
              Select your portal<br />to continue
            </h2>
            <p className="text-base text-slate-500 mt-3 leading-relaxed max-w-xl">
              Sign in to your account or create a new profile to start donating items or managing non-profit resource distribution.
            </p>
          </div>

          {/* Portal Selection Cards: Expanded Width & Content */}
          <div className="grid gap-6 sm:grid-cols-2 w-full">
            {/* Donor Card */}
            <div className="group relative rounded-3xl border-2 border-slate-200/90 bg-[#fbfcfd] p-7 hover:border-[#1b263b] hover:bg-white hover:shadow-2xl hover:shadow-slate-300/50 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="h-14 w-14 rounded-2xl bg-slate-100 group-hover:bg-[#1b263b] group-hover:text-white flex items-center justify-center text-3xl mb-5 transition-colors duration-300 shadow-xs">
                  🎁
                </div>
                <h3 className="text-xl font-black text-slate-900">Donors</h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed font-medium">
                  Donate unused books, clothes, food, and essentials to verified causes.
                </p>

                {/* Bullet Points */}
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>AI Item &amp; Quantity Detection</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>Doorstep Pickup Scheduling</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-amber-500 font-bold">★</span>
                    <span>Earn Points &amp; Rise on Leaderboard</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <Link
                  to="/login?role=donor"
                  className="block w-full text-center py-3.5 px-5 rounded-2xl bg-[#1b263b] hover:bg-[#283852] text-white text-xs font-black uppercase tracking-wider transition shadow-md hover:shadow-lg cursor-pointer"
                >
                  Donor Sign In
                </Link>
                <Link
                  to="/register?role=donor"
                  className="block w-full text-center py-3 px-5 rounded-2xl border border-slate-300 hover:bg-slate-50 hover:border-slate-400 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Create Account
                </Link>
              </div>
            </div>

            {/* NGO Card */}
            <div className="group relative rounded-3xl border-2 border-slate-200/90 bg-[#fbfcfd] p-7 hover:border-[#e2b96f] hover:bg-white hover:shadow-2xl hover:shadow-amber-200/40 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between">
              <div>
                <div className="h-14 w-14 rounded-2xl bg-amber-50 text-amber-800 group-hover:bg-[#e2b96f] group-hover:text-slate-950 flex items-center justify-center text-3xl mb-5 transition-colors duration-300 shadow-xs">
                  🏫
                </div>
                <h3 className="text-xl font-black text-slate-900">NGOs &amp; Charities</h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed font-medium">
                  Submit wishlists, accept allocations, and confirm physical deliveries.
                </p>

                {/* Bullet Points */}
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-[11px] font-semibold text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>Post Urgent Wishlist Needs</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>Live Match Recommendations</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-indigo-500 font-bold">✓</span>
                    <span>Verified Direct Handover</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <Link
                  to="/login?role=ngo"
                  className="block w-full text-center py-3.5 px-5 rounded-2xl bg-[#e2b96f] hover:bg-[#d4a85a] text-slate-950 text-xs font-black uppercase tracking-wider transition shadow-md hover:shadow-lg cursor-pointer"
                >
                  NGO Sign In
                </Link>
                <Link
                  to="/register?role=ngo"
                  className="block w-full text-center py-3 px-5 rounded-2xl border border-slate-300 hover:bg-slate-50 hover:border-slate-400 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Register Organization
                </Link>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <span>DonateBridge Platform · 2026</span>
          <Link
            to="/login?role=admin"
            className="text-slate-600 hover:text-[#1b263b] font-extrabold transition flex items-center gap-1 cursor-pointer"
          >
            Staff &amp; Admin Portal →
          </Link>
        </div>
      </div>

      {/* RIGHT SIDE: Attractive Editorial Logistics Panel with Rich Background Photo */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-[#0d1527] text-white min-h-screen">
        {/* Background Photo with Depth & Visibility */}
        <div
          className="absolute inset-0 bg-cover bg-center transform scale-105"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1593113598332-cd288d649433?ixlib=rb-4.0.3&auto=format&fit=crop&w=1800&q=85')`,
          }}
        />
        
        {/* Multi-layer Dark Gradient Overlays for High Legibility & Exact Look */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a1120]/90 via-[#0e172a]/82 to-[#1e293b]/85" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(226,185,111,0.12),_transparent_65%)]" />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-10 xl:p-14 2xl:p-16 h-full min-h-screen">
          
          {/* Top Headline */}
          <div className="space-y-4 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/60 border border-[#e2b96f]/40 backdrop-blur-sm shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[#e2b96f]" />
              <span className="text-[11px] font-extrabold tracking-[0.14em] text-[#e2b96f] uppercase">
                COMMUNITY RESOURCE LOGISTICS
              </span>
            </div>
            
            <h2 className="text-3xl xl:text-[38px] font-extrabold text-white tracking-tight leading-[1.18]">
              Making item donation<br />
              <span className="text-[#e2b96f]">direct</span>, transparent<br />
              &amp; structured.
            </h2>
            
            <p className="text-sm text-slate-300 leading-relaxed max-w-md font-normal">
              A centralized platform that bridges individual donors with certified non-profits — ensuring essential supplies reach the right hands without delay.
            </p>
          </div>

          {/* Process Steps */}
          <div className="space-y-3.5 max-w-lg my-6">
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-[0.18em]">
              HOW THE PLATFORM OPERATES
            </p>
            
            <div className="space-y-3">
              {[
                {
                  num: "01",
                  title: "Item Submission",
                  desc: "Donors log available items — textbooks, clothing, household goods — by voice or form."
                },
                {
                  num: "02",
                  title: "Intelligent Pairing",
                  desc: "Smart matching engine connects supplies with real-time verified NGO wishlist requests."
                },
                {
                  num: "03",
                  title: "Coordinated Handover",
                  desc: "Direct pickup scheduling with full milestone tracking from dispatch to receipt."
                }
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex items-start gap-4 p-4 rounded-2xl bg-[#0f172a]/55 border border-slate-700/60 backdrop-blur-md hover:border-[#e2b96f]/50 hover:bg-[#0f172a]/70 transition-all duration-300 shadow-md"
                >
                  <span className="text-sm font-black text-[#e2b96f] font-mono shrink-0 pt-0.5">
                    {step.num}
                  </span>
                  <div>
                    <h4 className="text-[15px] font-extrabold text-white tracking-tight">{step.title}</h4>
                    <p className="text-[12px] text-slate-300 mt-1 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Trust Indicators */}
          <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 max-w-lg">
            {[
              { title: "Verified NGOs", sub: "Admin-vetted registration" },
              { title: "Direct Handover", sub: "Zero storage delays" },
              { title: "Full Transparency", sub: "End-to-end tracking" }
            ].map((item) => (
              <div key={item.title}>
                <div className="text-xs font-extrabold text-white">{item.title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Welcome;