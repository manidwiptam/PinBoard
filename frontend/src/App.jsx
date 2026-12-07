import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useNavigate } from "react-router-dom";
import { apiRequest } from "./api/client";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Corkboard from "./components/Corkboard";
import NoticeModal from "./components/NoticeModal";
import StudentLogin from "./pages/StudentLogin";
import StudentRegister from "./pages/StudentRegister";
import AdminLogin from "./pages/AdminLogin";
import AdminInviteRegister from "./pages/AdminInviteRegister";
import AdminManage from "./pages/AdminManage";
import CreateNotice from "./pages/CreateNotice";
import EditNotice from "./pages/EditNotice";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import PinnedNotices from "./pages/PinnedNotices";
import ArchivedNotices from "./pages/ArchivedNotices";
import Notifications from "./pages/Notifications";

function BoardView() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [yearFilter, setYearFilter] = useState("");
  const [fetching, setFetching] = useState(false);

  const loadNotices = useCallback(async () => {
    if (!user) {
      setNotices([]);
      return;
    }
    setFetching(true);
    try {
      const qs = user.role === "admin" && yearFilter ? `?year=${yearFilter}` : "";
      const data = await apiRequest(`/notices${qs}`);
      setNotices(data.notices || []);
    } catch {
      setNotices([]);
    } finally {
      setFetching(false);
    }
  }, [user, yearFilter]);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  async function handleDelete(notice) {
    if (!window.confirm(`Delete "${notice.title}"?`)) return;
    await apiRequest(`/notices/${notice.id}`, { method: "DELETE" });
    setSelectedNotice(null);
    loadNotices();
  }

  async function handleMoveNotice(noticeId, posX, posY) {
    setNotices((prev) =>
      prev.map((n) => (n.id === noticeId ? { ...n, pos_x: posX, pos_y: posY } : n))
    );
    try {
      await apiRequest(`/notices/${noticeId}/position`, {
        method: "PATCH",
        body: JSON.stringify({ pos_x: posX, pos_y: posY }),
      });
    } catch {
      loadNotices();
    }
  }

  async function handleTogglePin(notice) {
    const nextPinned = !notice.is_pinned;
    await apiRequest(`/notices/${notice.id}/pin`, {
      method: "PATCH",
      body: JSON.stringify({ is_pinned: nextPinned }),
    });
    setSelectedNotice((prev) => (prev ? { ...prev, is_pinned: nextPinned } : null));
    loadNotices();
  }

  if (loading || fetching) {
    return (
      <div className="flex-1 corkboard-surface flex items-center justify-center text-emerald-100 text-sm">
        Loading notice board...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 p-3 sm:p-5 bg-[#13291e] flex flex-col">
        <div className="flex-1 rounded-lg corkboard-frame corkboard-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#fef9c3] text-stone-800 rounded-sm border border-[#fde047] shadow-2xl p-6 text-center relative">
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-600 border-2 border-red-200 shadow" />
            <h1 className="text-2xl font-bold mb-1">Welcome to PinBoard</h1>
            <p className="text-xs text-stone-600 mb-5">
              Every Notice. One Board. Sign in to view campus announcements for your academic year.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <Link
                to="/login"
                className="px-4 py-2 rounded bg-[#1b3a2a] text-emerald-50 text-sm font-semibold hover:bg-[#244d38]"
              >
                Student Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded bg-amber-400 text-[#1b3a2a] text-sm font-semibold hover:bg-amber-300"
              >
                Student Register
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="bg-[#173324] border-b border-emerald-900/60 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100">
        {user.role === "admin" ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-emerald-200/80 mr-1">Filter by Year:</span>
            {[
              { value: "", label: "All" },
              { value: "1", label: "1st Year" },
              { value: "2", label: "2nd Year" },
              { value: "3", label: "3rd Year" },
              { value: "4", label: "4th Year" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setYearFilter(opt.value)}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  yearFilter === opt.value
                    ? "bg-amber-400 text-[#1b3a2a]"
                    : "bg-emerald-900/60 hover:bg-emerald-800/70 text-emerald-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : (
          <span>
            Showing notices for: <strong>Year {user.academic_year}</strong> &amp; All Years
          </span>
        )}
        <span className="text-emerald-200/75">{notices.length} active notice(s)</span>
      </div>
      <Corkboard
        notices={notices}
        onSelectNotice={setSelectedNotice}
        canDrag={user.role === "admin"}
        onMoveNotice={handleMoveNotice}
      />
      <NoticeModal
        notice={selectedNotice}
        user={user}
        onClose={() => setSelectedNotice(null)}
        onEdit={(n) => {
          setSelectedNotice(null);
          navigate(`/admin/notices/${n.id}/edit`);
        }}
        onDelete={handleDelete}
        onTogglePin={handleTogglePin}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-[#13291e]">
          <Navbar />
          <Routes>
            <Route path="/" element={<BoardView />} />
            <Route path="/login" element={<StudentLogin />} />
            <Route path="/register" element={<StudentRegister />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin/invite/:token" element={<AdminInviteRegister />} />
            <Route path="/admin/manage" element={<AdminManage />} />
            <Route path="/admin/notices/new" element={<CreateNotice />} />
            <Route path="/admin/notices/:id/edit" element={<EditNotice />} />
            <Route path="/pinned" element={<PinnedNotices />} />
            <Route path="/archived" element={<ArchivedNotices />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
