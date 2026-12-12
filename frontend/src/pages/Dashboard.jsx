import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { LayoutGrid, Pin, PlusCircle, ShieldCheck } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, loading } = useAuth();
  const [stats, setStats] = useState({ active: 0, pinned: 0, archived: 0 });
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setFetching(true);
    setError("");
    Promise.all([
      apiRequest("/notices"),
      apiRequest("/notices?archived=true"),
    ])
      .then(([activeRes, archRes]) => {
        const activeList = activeRes.notices || [];
        setStats({
          active: activeList.length,
          pinned: activeList.filter((n) => n.is_pinned).length,
          archived: (archRes.notices || []).length,
        });
      })
      .catch((err) => setError(err.message || "Failed to load dashboard stats."))
      .finally(() => setFetching(false));
  }, [user]);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  const isAdmin = user.role === "admin";

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#fef9c3] text-stone-800 rounded-sm border border-[#fde047] shadow-xl p-6">
          <h1 className="text-2xl font-bold">
            {isAdmin ? "Admin / Teacher Dashboard" : "Student Dashboard"}
          </h1>
          <p className="text-xs text-stone-600 mt-1">
            Welcome, {user.full_name}
            {!isAdmin && user.academic_year ? ` • Academic Year ${user.academic_year}` : ""}
          </p>

          {error && (
            <div className="mt-4 p-2.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
            <div className="p-4 rounded bg-white/80 border border-stone-200">
              <p className="text-xs uppercase font-semibold text-stone-500">Active Notices</p>
              <p className="text-2xl font-bold mt-1">{fetching ? "—" : stats.active}</p>
            </div>
            <div className="p-4 rounded bg-white/80 border border-stone-200">
              <p className="text-xs uppercase font-semibold text-stone-500">Pinned Notices</p>
              <p className="text-2xl font-bold mt-1">{fetching ? "—" : stats.pinned}</p>
            </div>
            <div className="p-4 rounded bg-white/80 border border-stone-200">
              <p className="text-xs uppercase font-semibold text-stone-500">Archived Notices</p>
              <p className="text-2xl font-bold mt-1">{fetching ? "—" : stats.archived}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#1b3a2a] text-emerald-50 text-sm font-semibold hover:bg-[#244d38]"
            >
              <LayoutGrid className="w-4 h-4" />
              Open Notice Board
            </Link>
            {isAdmin && (
              <>
                <Link
                  to="/admin/notices/new"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-amber-400 text-[#1b3a2a] text-sm font-semibold hover:bg-amber-300"
                >
                  <PlusCircle className="w-4 h-4" />
                  Post Notice
                </Link>
                <Link
                  to="/admin/manage"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-stone-800 text-white text-sm font-semibold hover:bg-stone-700"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Admin Management
                </Link>
              </>
            )}
            <Link
              to="/profile"
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-white border border-stone-300 text-stone-800 text-sm font-semibold hover:bg-stone-50"
            >
              <Pin className="w-4 h-4" />
              My Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
