import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import api from "../services/api";

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await api.get("notifications/", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (Array.isArray(response.data)) {
        setNotifications(response.data);
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
    }
  };

  // Poll every 15 seconds for near-live updates
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAsRead = async (id) => {
    const token = localStorage.getItem("token");
    try {
      await api.post(
        `notifications/${id}/read/`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications((current) =>
        current.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const handleMarkAllAsRead = async () => {
    const token = localStorage.getItem("token");
    setLoading(true);
    try {
      await api.post(
        "notifications/mark-all-read/",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications((current) => current.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const typeStyles = {
    Match: "bg-sky-50 text-sky-700 border-sky-200",
    Pickup: "bg-amber-50 text-[#93650f] border-amber-200",
    Fulfilled: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative h-11 w-11 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition cursor-pointer"
        title="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 max-h-96 overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-100 z-50 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="font-bold text-sm text-[#1b263b]">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                disabled={loading}
                className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#1b263b] transition disabled:opacity-50"
              >
                <CheckCheck size={13} />
                Mark all read
              </button>
            )}
          </div>

          <div className="overflow-y-auto flex-1">
            {notifications.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400 font-medium">
                No notifications yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => !n.is_read && handleMarkAsRead(n.id)}
                    className={`w-full text-left px-4 py-3 transition hover:bg-slate-50 ${
                      !n.is_read ? "bg-slate-50/70" : ""
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {!n.is_read && (
                        <span className="mt-1.5 h-2 w-2 rounded-full bg-[#e2b96f] shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <span
                          className={`inline-block mb-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            typeStyles[n.notification_type] ||
                            "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          {n.notification_type}
                        </span>
                        <p className="text-xs text-slate-700 leading-snug">{n.message}</p>
                        <p className="mt-1 text-[10px] text-slate-400 font-medium">
                          {formatTime(n.created_at)}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}