import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Pin } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import NoticeModal from "../components/NoticeModal";

export default function PinnedNotices() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [fetching, setFetching] = useState(true);

  const loadPinned = useCallback(() => {
    if (!user) return;
    setFetching(true);
    apiRequest("/notices?pinned=true")
      .then((data) => setNotices(data.notices || []))
      .catch(() => setNotices([]))
      .finally(() => setFetching(false));
  }, [user]);

  useEffect(() => {
    loadPinned();
  }, [loadPinned]);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  async function handleTogglePin(notice) {
    await apiRequest(`/notices/${notice.id}/pin`, {
      method: "PATCH",
      body: JSON.stringify({ is_pinned: !notice.is_pinned }),
    });
    setSelectedNotice(null);
    loadPinned();
  }

  async function handleDelete(notice) {
    if (!window.confirm(`Delete "${notice.title}"?`)) return;
    await apiRequest(`/notices/${notice.id}`, { method: "DELETE" });
    setSelectedNotice(null);
    loadPinned();
  }

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-2 text-emerald-50 mb-5">
          <Pin className="w-5 h-5 text-amber-400" />
          <h1 className="text-2xl font-bold">Pinned Notices</h1>
        </div>

        {fetching ? (
          <p className="text-sm text-emerald-100">Loading pinned notices...</p>
        ) : notices.length === 0 ? (
          <div className="bg-black/25 text-emerald-100 p-6 rounded-lg border border-emerald-200/15 text-sm">
            No pinned notices at the moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {notices.map((n) => (
              <div
                key={n.id}
                onClick={() => setSelectedNotice(n)}
                className="bg-[#fef08a] text-stone-800 p-4 pt-5 rounded-sm border border-[#fde047] shadow-lg cursor-pointer hover:shadow-xl transition-shadow relative ring-2 ring-red-500/70"
              >
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-600 border-2 border-red-200 shadow" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                  {n.category}
                </span>
                <h2 className="font-bold text-base mt-1 mb-1.5 line-clamp-2">{n.title}</h2>
                <p className="text-xs text-stone-700 line-clamp-3 mb-3">{n.description}</p>
                <div className="text-[11px] text-stone-600 flex justify-between border-t border-black/10 pt-2">
                  <span>{n.target_years_label}</span>
                  <span>{n.created_date}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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
    </div>
  );
}
