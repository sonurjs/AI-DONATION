import { Link } from "react-router-dom";

function Welcome() {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f8fafc]">
      {/* LEFT SIDE: Portals Login Select */}
      <div className="w-full md:w-1/2 flex flex-col justify-center items-center p-6 md:p-12 bg-white relative">
        <div className="w-full max-w-xl space-y-6 md:space-y-8 animate-fadeIn">
          {/* Logo / Header */}
          <div className="text-center md:text-left">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#1b263b] text-white text-2xl shadow-md mb-4">
              🤝
            </div>
            <h1 className="text-4xl font-extrabold text-[#1b263b] tracking-tight">
              DonateBridge
            </h1>
            <p className="mt-2 text-slate-500 text-xs md:text-sm font-semibold">
              Connecting donors with NGOs intelligently to ensure every contribution makes a real impact.
            </p>
          </div>

          {/* Donor and NGO Cards/Buttons */}
          <div className="grid gap-5 sm:grid-cols-2 mt-2">
            {/* Donor Option */}
            <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col justify-between hover:shadow-md hover:border-slate-200 transition duration-300">
              <div>
                <div className="text-2xl mb-3">🎁</div>
                <h3 className="text-base font-black text-[#1b263b]">Donor Portal</h3>
                <p className="mt-1 text-[11px] text-slate-500 font-semibold leading-relaxed">
                  Donate books, clothing, items, and track your donation pickup status.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/login?role=donor"
                  className="block w-full rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white py-2.5 text-xs font-bold shadow-xs transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Login as Donor
                </Link>
                <Link
                  to="/register?role=donor"
                  className="block w-full rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#1b263b] py-2.5 text-xs font-bold transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Create Donor Account
                </Link>
              </div>
            </div>

            {/* NGO Option */}
            <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-5 flex flex-col justify-between hover:shadow-md hover:border-slate-200 transition duration-300">
              <div>
                <div className="text-2xl mb-3">🏫</div>
                <h3 className="text-base font-black text-[#1b263b]">NGO Portal</h3>
                <p className="mt-1 text-[11px] text-slate-500 font-semibold leading-relaxed">
                  Submit resource requests, confirm donation pickups, and manage needs.
                </p>
              </div>
              <div className="mt-5 space-y-2">
                <Link
                  to="/login?role=ngo"
                  className="block w-full rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] py-2.5 text-xs font-black shadow-xs transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Login as NGO
                </Link>
                <Link
                  to="/register?role=ngo"
                  className="block w-full rounded-xl border border-[#e2b96f] bg-white hover:bg-[#e2b96f]/5 text-[#1b263b] py-2.5 text-xs font-bold transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Register NGO
                </Link>
              </div>
            </div>
          </div>

          {/* Footer Navigation */}
          <div className="flex flex-col sm:flex-row items-center justify-between pt-5 text-[10px] font-semibold text-slate-400 border-t border-slate-100 gap-2">
            <span>© 2026 DonateBridge | Infosys Internship Project</span>
            <Link
              to="/login?role=admin"
              className="text-[#1b263b] hover:text-[#415a77] hover:underline font-extrabold transition cursor-pointer"
            >
              System Admin Portal
            </Link>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Slogans & Illustration Background */}
      <div className="hidden md:flex w-1/2 bg-[#1b263b] relative items-center justify-center p-12 overflow-hidden select-none">
        {/* Full-width and height illustration background */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-95 scale-102 hover:scale-105 transition-transform duration-10000 ease-out"
          style={{ backgroundImage: "url('/login_illustration.jpg')" }}
        />
        {/* Soft elegant gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1b263b]/95 via-[#1b263b]/40 to-transparent" />
        
        {/* Overlay quote text */}
        <div className="relative z-10 text-center max-w-lg space-y-4 px-6 pt-96">
          <h2 className="text-2xl md:text-3xl font-black text-white leading-tight drop-shadow-md">
            Bridging Surplus and Needs
          </h2>
          <p className="text-sm font-medium text-slate-200/90 leading-relaxed max-w-md mx-auto drop-shadow-xs">
            Connecting generous donors and verified NGOs using intelligent resource matching, so that not a single piece of clothing or book goes to waste.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Welcome;
