import { Link } from "react-router-dom";

function Welcome() {
  return (
    <div className="min-h-screen bg-linear-to-br from-[#1b263b] via-[#22324b] to-[#415a77] flex items-center justify-center relative overflow-hidden px-4">
      {/* Decorative Blur Circles */}
      <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-[#e2b96f]/10 blur-3xl" />
      <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-white/10 blur-3xl" />

      <div className="relative w-full max-w-2xl animate-scaleUp">
        <div className="rounded-[2.25rem] border border-white/10 bg-white p-8 md:p-12 shadow-2xl shadow-black/30 text-center">
          {/* Logo / Icon */}
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1b263b] text-white text-3xl shadow-lg mb-6">
            🤝
          </div>

          <h1 className="text-4xl font-extrabold text-[#1b263b] tracking-tight md:text-5xl leading-tight">
            DonateBridge
          </h1>
          <p className="mt-3 text-slate-500 text-sm md:text-base font-semibold max-w-md mx-auto">
            Connecting donors with NGOs intelligently to ensure every contribution makes a real impact.
          </p>

          {/* Donor and NGO Cards/Buttons */}
          <div className="grid gap-6 md:grid-cols-2 mt-10">
            {/* Donor Option */}
            <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-6 flex flex-col justify-between hover:shadow-lg transition duration-300">
              <div>
                <div className="text-3xl mb-4">🎁</div>
                <h3 className="text-xl font-bold text-[#1b263b]">Donor Portal</h3>
                <p className="mt-2 text-xs text-slate-500 font-semibold leading-relaxed">
                  Donate books, clothing, items, and track your donation pickup status.
                </p>
              </div>
              <div className="mt-6 space-y-3">
                <Link
                  to="/login?role=donor"
                  className="block w-full rounded-xl bg-[#1b263b] hover:bg-[#23304a] text-white py-3 text-xs font-bold shadow-md transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Login as Donor
                </Link>
                <Link
                  to="/register?role=donor"
                  className="block w-full rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#1b263b] py-3 text-xs font-bold transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Create Donor Account
                </Link>
              </div>
            </div>

            {/* NGO Option */}
            <div className="rounded-2xl border border-slate-100 bg-[#f8fafc] p-6 flex flex-col justify-between hover:shadow-lg transition duration-300">
              <div>
                <div className="text-3xl mb-4">🏫</div>
                <h3 className="text-xl font-bold text-[#1b263b]">NGO Portal</h3>
                <p className="mt-2 text-xs text-slate-500 font-semibold leading-relaxed">
                  Submit resource requests, confirm donation pickups, and manage needs.
                </p>
              </div>
              <div className="mt-6 space-y-3">
                <Link
                  to="/login?role=ngo"
                  className="block w-full rounded-xl bg-[#e2b96f] hover:bg-[#d9aa53] text-[#1b263b] py-3 text-xs font-black shadow-md transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Login as NGO
                </Link>
                <Link
                  to="/register?role=ngo"
                  className="block w-full rounded-xl border border-[#e2b96f] bg-white hover:bg-[#e2b96f]/5 text-[#1b263b] py-3 text-xs font-bold transition hover:-translate-y-0.5 duration-200 text-center cursor-pointer"
                >
                  Register NGO
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 text-xs text-slate-400 font-medium flex flex-col items-center gap-2">
            <span>© 2026 DonateBridge | Infosys Internship Project</span>
            <Link
              to="/login?role=admin"
              className="text-[10px] text-slate-450 hover:text-[#1b263b] hover:underline font-extrabold transition cursor-pointer"
            >
              System Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Welcome;
