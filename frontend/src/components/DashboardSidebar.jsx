export default function DashboardSidebar({ profile, userType, navItems, activeSection, setActiveSection, initials }) {
  return (
    <aside className="fixed left-0 top-0 w-[260px] bg-[#324764] h-screen text-white flex flex-col">
      <div className="px-6 py-7 border-b border-slate-700">
        <h2 className="text-2xl font-bold">🤝 DonateAI</h2>
        <p className="text-sm text-slate-400 mt-1">Donation Dashboard</p>
      </div>

      <nav className="flex-1 mt-6 px-4 space-y-2">
        {navItems.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveSection(key)}
            className={`w-full flex items-center gap-3 px-4 py-4 rounded-xl transition ${
              activeSection === key ? "bg-slate-600 text-white" : "text-slate-300 hover:bg-slate-700"
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
