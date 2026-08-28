import { LogOut, X } from "lucide-react";

export default function DashboardSidebar({ navItems, activeSection, setActiveSection, onLogout, isOpen, setIsOpen }) {
  return (
    <>
      {/* Mobile background overlay backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden transition-all duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside className={`fixed left-0 top-0 w-[260px] bg-[#0f172a] h-screen text-slate-300 flex flex-col border-r border-slate-850 z-50 transition-all duration-300 ${
        isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
      }`}>
        {/* Brand logo header */}
        <div className="px-6 py-6 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xl">🤝</span>
              <span className="text-lg font-extrabold text-white tracking-tight">DonateBridge</span>
            </div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Intelligent Donation</p>
          </div>
          {/* Close button for mobile */}
          <button
            onClick={() => setIsOpen(false)}
            className="md:hidden p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            title="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Main navigation links */}
        <nav className="flex-1 mt-6 px-4 space-y-1.5 overflow-y-auto">
          {navItems.map(({ key, label, icon: Icon }) => {
            const isActive = activeSection === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setActiveSection(key);
                  setIsOpen(false); // Close sidebar on selection (mobile)
                }}
                className={`w-full flex items-center text-left gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-[#e2b96f] text-[#0f172a] shadow-lg shadow-[#e2b96f]/10"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <Icon size={18} className={isActive ? "text-[#0f172a]" : "text-slate-400"} />
                {label}
              </button>
            );
          })}
        </nav>

        {/* Bottom info & logout section */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={onLogout}
            className="w-full flex items-center text-left gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-rose-400 hover:bg-rose-950/30 hover:text-rose-300 transition-all duration-200 cursor-pointer"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
