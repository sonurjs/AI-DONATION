import { useState, useEffect, useRef } from "react";
import { 
  Bell, 
  Heart, 
  Menu, 
  CheckCircle2, 
  Calendar, 
  Sparkles, 
  Package, 
  AlertCircle, 
  Trash2,
  Sun,
  Moon
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000/api";

export default function DashboardHeader({ 
  name = "User", 
  username, 
  initials = "U", 
  subtitle = "Welcome back 👋", 
  onMenuClick,
  activeSection,
  setActiveSection = () => {},
  isNgo = false
}) {
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "light");

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  const displayUser = (username || name || "User").split("@")[0];

  // Notification States
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const dropdownRef = useRef(null);

  // Poll for unread count
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    fetchUnreadCount();

    const interval = setInterval(() => {
      fetchUnreadCount();
    }, 30000); // 30s polling

    return () => clearInterval(interval);
  }, []);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchUnreadCount = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications/unread-count/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.count);
      }
    } catch (err) {
      console.error("Failed to fetch unread count", err);
    }
  };

  const fetchNotifications = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/notifications/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      } else {
        setError("Unable to load notifications");
      }
    } catch (err) {
      console.error("Failed to fetch notifications", err);
      setError("Unable to load notifications");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications/mark-all-read/`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error("Failed to mark all notifications as read", err);
    }
  };

  const handleNotificationClick = async (notif) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    // Mark as read in backend & frontend state
    if (!notif.is_read) {
      try {
        await fetch(`${API_BASE}/notifications/${notif.id}/read/`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (err) {
        console.error("Failed to mark notification as read", err);
      }
    }

    setIsOpen(false);

    // Redirect mapping
    if (isNgo) {
      // NGO tabs: "dashboard", "create_request", "my_requests", "matched_donations", "profile"
      if (
        notif.notification_type === "DONATION_SUBMITTED" ||
        notif.notification_type === "MATCH_CREATED" ||
        notif.notification_type === "PARTIAL_MATCH" ||
        notif.notification_type === "FULL_MATCH" ||
        notif.notification_type === "PICKUP_SCHEDULED" ||
        notif.notification_type === "PICKUP_CONFIRMED"
      ) {
        setActiveSection("matched_donations");
      } else {
        setActiveSection("dashboard");
      }
    } else {
      // Donor sections: "dashboard", "profile", "upload", "cart", "donations", "matches", "ngos", "settings"
      if (notif.notification_type === "NGO_REQUEST_CREATED") {
        setActiveSection("ngos");
      } else if (
        notif.notification_type === "MATCH_CREATED" ||
        notif.notification_type === "PARTIAL_MATCH" ||
        notif.notification_type === "FULL_MATCH" ||
        notif.notification_type === "PICKUP_SCHEDULED" ||
        notif.notification_type === "PICKUP_CONFIRMED"
      ) {
        setActiveSection("matches");
      } else {
        setActiveSection("dashboard");
      }
    }
  };

  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHr / 24);

    if (diffSec < 60) return "Just now";
    if (diffMin < 60) return `${diffMin} min ago`;
    if (diffHr < 24) return `${diffHr} hour${diffHr > 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const getIcon = (type) => {
    switch (type) {
      case "NGO_REQUEST_CREATED":
        return <Bell size={15} className="text-amber-500" />;
      case "DONATION_SUBMITTED":
        return <Package size={15} className="text-blue-500" />;
      case "MATCH_CREATED":
      case "PARTIAL_MATCH":
      case "FULL_MATCH":
        return <Sparkles size={15} className="text-emerald-500" />;
      case "PICKUP_SCHEDULED":
        return <Calendar size={15} className="text-indigo-500" />;
      case "PICKUP_CONFIRMED":
        return <CheckCircle2 size={15} className="text-teal-500" />;
      default:
        return <Bell size={15} className="text-slate-500" />;
    }
  };

  const SkeletonRow = () => (
    <div className="px-5 py-4 animate-pulse flex gap-3">
      <div className="h-8 w-8 rounded-xl bg-slate-100 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-1/3 bg-slate-100 rounded" />
        <div className="h-3 w-3/4 bg-slate-100 rounded" />
        <div className="h-2 w-1/4 bg-slate-100 rounded" />
      </div>
    </div>
  );

  return (
    <header className="fixed top-0 left-0 md:left-[260px] right-0 h-20 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 z-40 transition-all duration-300">
      <div className="h-full flex items-center justify-between px-6 sm:px-8">
        {/* Left contextual headings with mobile hamburger menu */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="md:hidden p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Toggle Menu"
          >
            <Menu size={18} />
          </button>
          <div>
            <h1 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 tracking-tight leading-tight">{subtitle}</h1>
          </div>
        </div>

        {/* Right user identity avatar & actions */}
        <div className="flex items-center gap-3">
          
          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-all duration-150 cursor-pointer shadow-2xs"
            title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
          >
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>

          {/* Notification Bell with Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => {
                setIsOpen(!isOpen);
                if (!isOpen) {
                  fetchNotifications();
                }
              }}
              className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 transition-all duration-150 cursor-pointer relative shadow-2xs"
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-black text-[10px] h-5 min-w-[20px] px-1 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 shadow-sm animate-pulse">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* Dropdown Box */}
            {isOpen && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden transition-all duration-200">
                <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-850">
                  <span className="font-bold text-slate-800 dark:text-slate-100 text-sm flex items-center gap-2">
                    Notifications
                    {unreadCount > 0 && (
                      <span className="bg-rose-500/10 text-rose-500 dark:bg-rose-500/20 text-[10px] px-2 py-0.5 rounded-full font-black">
                        {unreadCount} New
                      </span>
                    )}
                  </span>
                  {notifications.some(n => !n.is_read) && (
                    <button 
                      onClick={handleMarkAllRead}
                      className="text-[11px] text-[#e2b96f] hover:text-[#d9aa53] font-black transition cursor-pointer"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                {/* Notifications Scroll Area */}
                <div className="max-h-[350px] overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800">
                  {loading ? (
                    <>
                      <SkeletonRow />
                      <SkeletonRow />
                      <SkeletonRow />
                    </>
                  ) : error ? (
                    <div className="px-5 py-8 text-center text-xs text-red-500 font-semibold flex flex-col items-center gap-2">
                      <AlertCircle size={24} className="text-red-400" />
                      {error}
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-5 py-10 text-center flex flex-col items-center justify-center gap-2.5">
                      <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <Bell size={20} />
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-800 dark:text-slate-200">No new notifications</p>
                        <p className="text-[11px] text-slate-400 font-bold mt-0.5">You're all caught up.</p>
                      </div>
                    </div>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`px-5 py-3.5 flex gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition duration-150 cursor-pointer ${
                          !notif.is_read ? 'bg-[#e2b96f]/5 dark:bg-[#e2b96f]/10' : ''
                        }`}
                      >
                        <div className={`h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          !notif.is_read ? 'bg-white dark:bg-slate-800 border border-[#e2b96f]/20 shadow-xs' : 'bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700'
                        }`}>
                          {getIcon(notif.notification_type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[11px] uppercase tracking-wider font-extrabold ${
                              !notif.is_read ? 'text-[#e2b96f]' : 'text-slate-400'
                            }`}>
                              {notif.title}
                            </span>
                            <span className="text-[9px] text-slate-400 font-bold whitespace-nowrap">
                              {formatTimeAgo(notif.created_at)}
                            </span>
                          </div>
                          <p className={`text-xs mt-0.5 leading-relaxed break-words whitespace-pre-line ${
                            !notif.is_read ? 'text-slate-800 dark:text-slate-200 font-bold' : 'text-slate-500 dark:text-slate-400 font-medium'
                          }`}>
                            {notif.message}
                          </p>
                        </div>
                        {!notif.is_read && (
                          <div className="h-2 w-2 rounded-full bg-rose-500 mt-2 flex-shrink-0" />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block" />

          {/* User Initial Avatar Badge */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-900 dark:bg-slate-800 border border-slate-800 dark:border-slate-700 flex items-center justify-center text-white font-extrabold text-xs shadow-sm">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-black text-slate-800 dark:text-slate-100 leading-none">{displayUser}</div>
              <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-1 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
                <span>Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
