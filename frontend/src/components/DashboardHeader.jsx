import NotificationBell from "./NotificationBell";

export default function DashboardHeader({ initials, onLogout }) {
  return (
    <header className="fixed top-0 left-[260px] right-0 h-20 bg-white border-b shadow-sm z-40">
      <div className="h-full flex items-center justify-between px-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">AI Donation Management</h1>
          <p className="text-sm text-slate-500">Welcome back 👋</p>
        </div>

        <div className="flex items-center gap-4">
          <NotificationBell />

          <div className="h-11 w-11 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold">
            {initials}
          </div>

          <button
            onClick={onLogout}
            className="bg-slate-500 hover:bg-slate-600 text-white px-4 py-2 rounded-xl"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}