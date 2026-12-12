import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, LogOut, Pin, PlusCircle, X } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState(null);
  const seenIdsRef = useRef(null);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setToast(null);
      seenIdsRef.current = null;
      return;
    }

    let cancelled = false;

    async function fetchNotifications() {
      try {
        const data = await apiRequest("/notifications");
        if (cancelled) return;
        const list = data.notifications || [];
        setUnreadCount(data.unread_count || 0);

        const currentIds = new Set(list.map((n) => n.id));
        if (seenIdsRef.current !== null) {
          const newest = list.find((n) => !n.is_read && !seenIdsRef.current.has(n.id));
          if (newest) {
            setToast(newest);
            if ("Notification" in window && Notification.permission === "granted") {
              try {
                new Notification(newest.title, { body: newest.message });
              } catch {
                // Ignore if browser blocks Notification constructor
              }
            }
          }
        }
        seenIdsRef.current = currentIds;
      } catch {
        // Ignore transient polling errors
      }
    }

    fetchNotifications();
    const timer = setInterval(fetchNotifications, 10000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user, location.pathname]);

  return (
    <>
      <header className="bg-[#1b3a2a] text-emerald-50 border-b border-emerald-900/60 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400 text-[#1b3a2a] shadow">
              <Pin className="w-4 h-4 -rotate-45" />
            </span>
            <div className="leading-tight">
              <span className="font-bold text-lg tracking-tight">PinBoard</span>
              <span className="hidden sm:inline-block ml-2.5 text-xs text-emerald-200/80 font-medium">
                Every Notice. One Board.
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 text-sm">
            <Link
              to="/"
              className="px-3 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
            >
              Notice Board
            </Link>

            {user && (
              <>
                <Link
                  to="/pinned"
                  className="px-3 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
                >
                  Pinned
                </Link>
                <Link
                  to="/archived"
                  className="px-3 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
                >
                  Archive
                </Link>
                <Link
                  to="/dashboard"
                  className="px-3 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
                >
                  Dashboard
                </Link>
                <Link
                  to="/notifications"
                  className="relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] font-bold leading-4">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </>
            )}

            {user?.role === "admin" && (
              <>
                <Link
                  to="/admin/notices/new"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-400 text-[#1b3a2a] font-semibold hover:bg-amber-300 transition-colors"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Post Notice
                </Link>
                <Link
                  to="/admin/manage"
                  className="px-3 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
                >
                  Admin
                </Link>
              </>
            )}

            {user ? (
              <div className="flex items-center gap-2 ml-1">
                <Link
                  to="/profile"
                  className="hidden sm:inline-block text-xs px-2.5 py-1 rounded bg-emerald-900/70 hover:bg-emerald-800 text-emerald-100 transition-colors"
                >
                  {user.full_name}
                  {user.role === "admin"
                    ? " • Admin"
                    : user.academic_year
                    ? ` • Year ${user.academic_year}`
                    : ""}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-900/80 hover:bg-emerald-800 text-emerald-100 text-xs font-medium transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/admin/login"
                  className="px-3 py-1.5 rounded-md hover:bg-emerald-900/60 text-emerald-100 font-medium transition-colors"
                >
                  Admin
                </Link>
                <Link
                  to="/register"
                  className="px-3 py-1.5 rounded-md bg-amber-400 text-[#1b3a2a] font-semibold hover:bg-amber-300 transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {toast && (
        <div
          onClick={() => {
            setToast(null);
            navigate("/notifications");
          }}
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#fef08a] text-stone-900 border border-[#fde047] rounded-md shadow-2xl p-4 cursor-pointer flex items-start gap-3"
        >
          <Bell className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-red-700">
              New Notice Posted
            </p>
            <p className="font-bold text-sm truncate">{toast.title}</p>
            <p className="text-xs text-stone-700 line-clamp-2 mt-0.5">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setToast(null);
            }}
            className="p-1 rounded hover:bg-black/10"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}
