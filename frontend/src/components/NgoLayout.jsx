import { Link } from "react-router-dom";
import { BarChart3, ClipboardList, Package, Sparkles } from "lucide-react";
import NotificationBell from "./NotificationBell";

export default function NgoLayout({ profile, activeSection, setActiveSection, onLogout, children }) {
  const initials = profile?.name
    ? profile.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")
    : "NGO";

  const navItems = [
    { key: "dashboard", label: "Dashboard Overview", icon: BarChart3 },
    { key: "create_request", label: "Create Request", icon: ClipboardList },
    { key: "my_requests", label: "My Requests", icon: Package },
    { key: "matched_donations", label: "Matched Donations", icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      {/* HEADER */}
      <header className="fixed top-0 left-[260px] right-0 h-20 bg-white border-b border-slate-200/80 shadow-sm z-40">
        <div className="h-full flex items-center justify-between px-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">AI Donation Management</h1>
            <p className="text-sm text-slate-500 font-medium">NGO Workspace 👋</p>
          </div>

          <div className="flex items-center gap-4">
            <NotificationBell />

            <button
              onClick={() => setActiveSection("profile")}
              className="h-11 w-11 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center text-white font-bold transition cursor-pointer"
              title="View Profile Details"
            >
              {initials}
            </button>

            <button
              onClick={onLogout}
              className="bg-slate-500 hover:bg-slate-600 text-white px-4 py-2 rounded-xl font-semibold text-sm transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* SIDEBAR */}
      <aside className="fixed left-0 top-0 w-[260px] bg-[#324764] h-screen text-white flex flex-col z-50">
        <div className="px-6 py-7 border-b border-slate-700">
          <h2 className="text-2xl font-bold flex items-center gap-2">🤝 DonateAI</h2>
          <p className="text-sm text-slate-400 mt-1 font-medium">NGO Dashboard</p>
        </div>

        <nav className="flex-1 mt-6 px-4 space-y-2">
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveSection(key)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl font-semibold text-sm transition ${
                activeSection === key
                  ? "bg-slate-600 text-white shadow-lg"
                  : "text-slate-300 hover:bg-slate-700/60 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        {/* BOTTOM DECORATION */}
        <div className="p-6 border-t border-slate-700">
          <div className="rounded-2xl bg-slate-700/40 p-4 text-center">
            <p className="text-xs text-slate-300 leading-relaxed">
              Serving the community with transparency and efficiency.
            </p>
            <Link
              to="/"
              className="mt-3 inline-block w-full rounded-xl bg-[#e2b96f] py-2 text-xs font-bold text-[#1b263b] hover:bg-[#d9aa53] transition"
            >
              Go to Home Page
            </Link>
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="ml-65 pt-24 px-10 pb-8 min-h-screen bg-slate-100">
        <div className="mx-auto max-w-7xl space-y-6">
          {children}
        </div>
      </main>
    </div>
  );
}