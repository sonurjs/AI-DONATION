import { Link } from "react-router-dom";

export default function NgoLayout({ profile, activeSection, setActiveSection, children }) {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1400px] gap-6 px-4 py-6">
        <aside className="w-full max-w-[280px] rounded-3xl bg-white p-6 shadow-xl shadow-black/5">
          <div className="mb-8">
            <div className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">NGO Space</div>
            <h2 className="mt-4 text-2xl font-black text-[#1b263b]">{profile?.name || "NGO"}</h2>
            <p className="mt-2 text-sm text-slate-500">{profile?.email || "No email"}</p>
          </div>

          <nav className="space-y-3">
            {[
              { key: "dashboard", label: "Dashboard" },
              { key: "requests", label: "Requests" },
              { key: "inventory", label: "Inventory" },
              { key: "volunteers", label: "Volunteers" },
              { key: "profile", label: "Profile" },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveSection(item.key)}
                className={`w-full rounded-2xl px-4 py-3 text-left font-semibold transition ${
                  activeSection === item.key
                    ? "bg-[#1b263b] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-10 rounded-3xl bg-[#1b263b] p-5 text-white">
            <p className="font-semibold">Need help?</p>
            <p className="mt-3 text-sm text-slate-200">
              Contact support or visit the dashboard docs for quick guidance.
            </p>
            <Link className="mt-4 inline-block rounded-2xl bg-[#e2b96f] px-4 py-2 font-bold text-[#1b263b]" to="/">
              Home
            </Link>
          </div>
        </aside>

        <main className="flex-1 space-y-6">{children}</main>
      </div>
    </div>
  );
}
