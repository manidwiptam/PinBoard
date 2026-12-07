import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, LogOut, Pin, PlusCircle } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }
    apiRequest("/notifications")
      .then((data) => setUnreadCount(data.unread_count || 0))
      .catch(() => {});
  }, [user, location.pathname]);

  return (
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
  );
}
