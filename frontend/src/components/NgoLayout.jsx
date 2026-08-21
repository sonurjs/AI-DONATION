import { useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, ClipboardList, Package, Sparkles, Settings, Bell } from "lucide-react";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";

export default function NgoLayout({ profile, activeSection, setActiveSection, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = (profile?.username || profile?.name || "NGO")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const navItems = [
    { key: "dashboard", label: "Dashboard", icon: BarChart3 },
    { key: "create_request", label: "Create Request", icon: ClipboardList },
    { key: "my_requests", label: "My Requests", icon: Package },
    { key: "matched_donations", label: "Matched Donations", icon: Sparkles },
    { key: "profile", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      {/* Shared Header Component */}
      <DashboardHeader
        name={profile?.name || "NGO Partner"}
        username={profile?.username}
        initials={initials}
        subtitle={`Welcome, ${(profile?.username || profile?.name || "NGO Partner").split('@')[0]} 👋`}
        onMenuClick={() => setSidebarOpen(true)}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        isNgo={true}
      />

      {/* Shared Sidebar Component */}
      <DashboardSidebar
        navItems={navItems}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        onLogout={onLogout}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />

      {/* Main Content Area */}
      <main className="ml-0 md:ml-[260px] pt-24 px-4 sm:px-10 pb-8 min-h-screen bg-slate-100 transition-all duration-300">
        <div className="mx-auto max-w-7xl space-y-6">
          {children}
        </div>
      </main>
    </div>
  );
}

