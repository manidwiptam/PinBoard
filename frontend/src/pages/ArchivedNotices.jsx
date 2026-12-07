import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Archive, RotateCcw } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import NoticeModal from "../components/NoticeModal";

export default function ArchivedNotices() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [fetching, setFetching] = useState(true);

  const loadArchived = useCallback(() => {
    if (!user) return;
    setFetching(true);
    apiRequest("/notices?archived=true")
      .then((data) => setNotices(data.notices || []))
      .catch(() => setNotices([]))
      .finally(() => setFetching(false));
  }, [user]);

  useEffect(() => {
    loadArchived();
  }, [loadArchived]);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  async function handleRestore(notice) {
    await apiRequest(`/notices/${notice.id}/archive`, {
      method: "PATCH",
      body: JSON.stringify({ is_archived: false, duration_days: 7 }),
    });
    setSelectedNotice(null);
    loadArchived();
  }

  async function handleDelete(notice) {
    if (!window.confirm(`Delete "${notice.title}"?`)) return;
    await apiRequest(`/notices/${notice.id}`, { method: "DELETE" });
    setSelectedNotice(null);
    loadArchived();
  }

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-2 text-emerald-50 mb-5">
          <Archive className="w-5 h-5 text-amber-400" />
          <h1 className="text-2xl font-bold">Archived Notices</h1>
        </div>

        {fetching ? (
          <p className="text-sm text-emerald-100">Loading archived notices...</p>
        ) : notices.length === 0 ? (
          <div className="bg-black/25 text-emerald-100 p-6 rounded-lg border border-emerald-200/15 text-sm">
            No archived notices found.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {notices.map((n) => (
              <div
                key={n.id}
                onClick={() => setSelectedNotice(n)}
                className="bg-[#fef3c7]/90 text-stone-800 p-4 rounded-sm border border-[#fde68a] shadow-lg cursor-pointer hover:shadow-xl transition-shadow flex flex-col justify-between"
              >
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-600">
                    {n.category} • Expired {n.expires_date}
                  </span>
                  <h2 className="font-bold text-base mt-1 mb-1.5 line-clamp-2">{n.title}</h2>
                  <p className="text-xs text-stone-700 line-clamp-3 mb-3">{n.description}</p>
                </div>

                <div className="flex items-center justify-between border-t border-black/10 pt-2 text-[11px] text-stone-600">
                  <span>{n.target_years_label}</span>
                  {user.role === "admin" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRestore(n);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-900 text-white hover:bg-emerald-800 font-medium"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore (7d)
                    </button>
                  )}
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
      />
    </div>
  );
}
