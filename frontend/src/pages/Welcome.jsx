import { Link } from "react-router-dom";

function Welcome() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f8fafc] font-outfit">
      {/* LEFT SIDE: Clean Portal Entry */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white z-10">
        {/* Top Brand Bar */}
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-[#1b263b] text-white flex items-center justify-center text-xl font-bold shadow-xs">
            🤝
          </div>
          <div>
            <h1 className="text-xl font-black text-[#1b263b] tracking-tight leading-none">
              DonateBridge
            </h1>
            <p className="text-[11px] text-slate-400 font-semibold tracking-wide uppercase mt-0.5">
              Intelligent Resource Distribution
            </p>
          </div>
        </div>

        {/* Center Portal Selection */}
        <div className="my-8 space-y-6 max-w-lg">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Select your portal to continue
            </h2>
            <p className="text-sm text-slate-500 font-normal mt-1.5 leading-relaxed">
              Sign in to your account or register a new profile to start donating or requesting resources.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Donor Box */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-slate-400 hover:shadow-md transition duration-200 flex flex-col justify-between">
              <div>
                <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center text-base mb-3">
                  🎁
                </div>
                <h3 className="text-base font-bold text-slate-900">Donors</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Donate unused books, clothes, food, and essentials to verified causes.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/login?role=donor"
                  className="block w-full text-center py-2.5 px-4 rounded-xl bg-[#1b263b] hover:bg-[#283852] text-white text-xs font-bold transition cursor-pointer"
                >
                  Donor Sign In
                </Link>
                <Link
                  to="/register?role=donor"
                  className="block w-full text-center py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Create Account
                </Link>
              </div>
            </div>

            {/* NGO Box */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-amber-400 hover:shadow-md transition duration-200 flex flex-col justify-between">
              <div>
                <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-800 flex items-center justify-center text-base mb-3">
                  🏫
                </div>
                <h3 className="text-base font-bold text-slate-900">NGOs &amp; Charities</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Submit resource requirements and manage incoming item allocations.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/login?role=ngo"
                  className="block w-full text-center py-2.5 px-4 rounded-xl bg-[#e2b96f] hover:bg-[#d4a85a] text-slate-950 text-xs font-black transition cursor-pointer"
                >
                  NGO Sign In
                </Link>
                <Link
                  to="/register?role=ngo"
                  className="block w-full text-center py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Register Organization
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer Links */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <span>DonateBridge Platform · 2026</span>
          <Link
            to="/login?role=admin"
            className="text-slate-600 hover:text-slate-900 font-bold transition cursor-pointer"
          >
            Staff &amp; Admin Portal →
          </Link>
        </div>
      </div>

      {/* RIGHT SIDE: Grounded, Professional Editorial Overview */}
      <div className="hidden lg:flex w-1/2 bg-[#182338] text-white p-12 xl:p-16 flex-col justify-between border-l border-slate-800">
        {/* Editorial Header */}
        <div className="space-y-4 max-w-lg">
          <span className="text-xs font-extrabold tracking-widest text-[#e2b96f] uppercase">
            Community Resource Logistics
          </span>
          <h2 className="text-3xl xl:text-4xl font-extrabold text-white tracking-tight leading-snug">
            Making item donation direct, transparent, and structured.
          </h2>
          <p className="text-sm text-slate-300 font-normal leading-relaxed">
            A centralized distribution platform bridging individual donors with certified non-profit organizations to ensure essential supplies reach the right hands without delay.
          </p>
        </div>

        {/* Process Steps (How it Works) */}
        <div className="my-8 space-y-4 max-w-lg">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            How The Platform Operates
          </div>

          <div className="space-y-3">
            {/* Step 1 */}
            <div className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-sm font-black text-[#e2b96f] font-mono shrink-0 pt-0.5">01</span>
              <div>
                <h4 className="text-sm font-bold text-white">Item Submission</h4>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Donors log available items—such as textbooks, clothing, and household goods—by voice input or manual form entry.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-sm font-black text-[#e2b96f] font-mono shrink-0 pt-0.5">02</span>
              <div>
                <h4 className="text-sm font-bold text-white">Intelligent Requirement Pairing</h4>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  The matching engine pairs listed supplies with real-time verified wishlist requests from registered NGOs in the region.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex items-start gap-4 p-4 rounded-xl bg-white/[0.04] border border-white/10">
              <span className="text-sm font-black text-[#e2b96f] font-mono shrink-0 pt-0.5">03</span>
              <div>
                <h4 className="text-sm font-bold text-white">Coordinated Handover &amp; Audit</h4>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Pickups are scheduled directly, with complete milestone tracking from donor dispatch to confirmed NGO receipt.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Trust & Verification Badges */}
        <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-left max-w-lg">
          <div>
            <div className="text-xs font-extrabold text-white">Verified NGOs</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Registration vetted by administrators</div>
          </div>
          <div>
            <div className="text-xs font-extrabold text-white">Direct Handover</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Zero intermediary storage delays</div>
          </div>
          <div>
            <div className="text-xs font-extrabold text-white">Full Transparency</div>
            <div className="text-[11px] text-slate-400 mt-0.5">End-to-end status milestones</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Welcome;
