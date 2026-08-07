import { Link } from "react-router-dom";

function Welcome() {
  return (
    <div className="min-h-screen bg-[#f0f4f8] text-[#1b263b]">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <Link to="/" className="text-[1.05rem] font-extrabold tracking-tight text-[#1b263b]">
            🤝 AI Donation Management System
          </Link>

          <nav className="hidden items-center gap-8 text-[0.98rem] font-medium text-slate-600 md:flex">
           
           
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login?role=donor"
              className="rounded-xl bg-[#1b263b] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#1b263b]/20 transition hover:bg-[#23304a]"
            >
              Login as Donor
            </Link>
            <Link
              to="/login?role=ngo"
              className="rounded-xl bg-[#e2b96f] px-6 py-3 text-sm font-semibold text-[#1b263b] shadow-lg shadow-[#e2b96f]/30 transition hover:bg-[#d9aa53]"
            >
              Login as NGO
            </Link>
          </div>
        </div>
      </header>

      <main id="home" className="relative overflow-hidden bg-linear-to-br from-[#1b263b] via-[#334862] to-[#4c6482] px-6 py-20 text-white lg:px-10">
        <div className="absolute left-0 top-24 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute right-0 top-0 h-[28rem] w-[28rem] rounded-full bg-white/10 blur-3xl" />

        <section className="relative mx-auto flex max-w-5xl flex-col items-center text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm font-bold uppercase tracking-[0.18em] text-[#f0c06a]">
            🤖 AI-Powered Platform
          </div>

          <h1 className="max-w-4xl text-5xl font-black leading-tight tracking-tight text-white md:text-6xl lg:text-7xl">
            Connecting <span className="text-[#e2b96f]">Donors</span>
            <br />
            with NGOs Intelligently
          </h1>

          <p className="mt-8 max-w-3xl text-lg leading-8 text-white/80 md:text-xl">
            An AI-based system that matches your donations with verified NGOs based on location,
            category, and urgency - ensuring every contribution makes a real impact.
          </p>

          <div className="mt-14 flex flex-col gap-4 sm:flex-row">
            <Link
              to="/login?role=donor"
              className="rounded-2xl bg-[#e2b96f] px-10 py-4 text-lg font-bold text-[#1b263b] shadow-2xl shadow-[#e2b96f]/30 transition hover:-translate-y-0.5 hover:bg-[#d9aa53]"
            >
              🙋 Login as Donor
            </Link>
            <Link
              to="/login?role=ngo"
              className="rounded-2xl border-2 border-white/40 bg-transparent px-10 py-4 text-lg font-bold text-white transition hover:-translate-y-0.5 hover:border-white hover:bg-white/10"
            >
              🏢 Login as NGO
            </Link>
          </div>
        </section>
      </main>

      <section className="bg-white px-6 py-12 lg:px-10">
        <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Stat value="500+" label="Donors Registered" />
          <Stat value="50+" label="NGOs Approved" />
          <Stat value="1000+" label="Donations Matched" />
          <Stat value="20+" label="Cities Covered" />
        </div>
      </section>

      <section id="how-it-works" className="px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <p className="text-center text-sm font-bold uppercase tracking-[0.2em] text-[#e2b96f]">
            Simple Process
          </p>
          <h2 className="mt-3 text-center text-3xl font-black text-[#1b263b] md:text-4xl">
            How It Works
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-slate-600">
            Three simple steps to make a difference
          </p>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            <HowCard
              step="Step 01"
              icon="🙋"
              title="Register as Donor"
              text="Create your account and list your donation items with details like category, quantity, and location."
              actionLabel="Start Donating →"
              actionTo="/register?role=donor"
            />
            <HowCard
              step="Step 02"
              icon="🤖"
              title="AI Matches Your Donation"
              text="Our intelligent engine automatically finds the best matching NGO based on your donation details."
            />
            <HowCard
              step="Step 03"
              icon="🏢"
              title="NGO Receives & Distributes"
              text="Verified NGOs receive matched donations and distribute them to those in need efficiently."
              actionLabel="Register NGO →"
              actionTo="/register?role=ngo"
            />
          </div>
        </div>
      </section>

      <footer className="bg-[#1b263b] px-6 py-6 text-center text-sm text-white/70 lg:px-10">
        © 2026 AI Donation Management System | Infosys Internship Project
      </footer>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div className="rounded-2xl bg-white p-6 text-center shadow-lg shadow-black/5">
      <div className="text-4xl font-black text-[#1b263b]">{value}</div>
      <div className="mt-2 text-sm text-slate-500">{label}</div>
    </div>
  );
}

function HowCard({ step, icon, title, text, actionLabel, actionTo }) {
  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-white p-8 shadow-xl shadow-black/5">
      <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#e2b96f]">{step}</div>
      <div className="mt-4 text-4xl">{icon}</div>
      <h3 className="mt-5 text-2xl font-extrabold text-[#1b263b]">{title}</h3>
      <p className="mt-4 leading-7 text-slate-600">{text}</p>
      {actionLabel ? (
        <Link
          to={actionTo}
          className="mt-6 inline-flex items-center font-semibold text-[#1b263b] transition hover:text-[#415a77]"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

export default Welcome;