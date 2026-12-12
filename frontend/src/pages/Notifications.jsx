import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { isFirebaseConfigured, registerFcmPushToken } from "../services/fcm";
import NoticeModal from "../components/NoticeModal";

export default function Notifications() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [permissionState, setPermissionState] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "default"
  );
  const [pushRegistered, setPushRegistered] = useState(false);
  const [pushMessage, setPushMessage] = useState("");

  const loadNotifications = useCallback(() => {
    if (!user) return;
    setFetching(true);
    apiRequest("/notifications")
      .then((data) => {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unread_count || 0);
      })
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  async function handleOpenNotification(notif) {
    if (!notif.is_read) {
      await apiRequest(`/notifications/${notif.id}/read`, { method: "PATCH" }).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    try {
      const data = await apiRequest(`/notices/${notif.notice_id}`);
      setSelectedNotice(data.notice);
    } catch {
      // Notice may have been deleted
    }
  }

  async function handleMarkAllRead() {
    await apiRequest("/notifications/read-all", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }

  async function handleEnablePush() {
    setPushMessage("");
    const res = await registerFcmPushToken();
    setPermissionState(res.permission);
    setPushRegistered(res.registered);
    if (res.registered) {
      setPushMessage("Browser push notifications enabled for this device.");
    } else if (res.error) {
      setPushMessage(res.error);
    }
  }

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2 text-emerald-50">
            <Bell className="w-5 h-5 text-amber-400" />
            <h1 className="text-2xl font-bold">Notifications</h1>
            {unreadCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-red-600 text-white font-semibold">
                {unreadCount} unread
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(permissionState !== "granted" || !pushRegistered) && (
              <button
                type="button"
                onClick={handleEnablePush}
                className="px-3 py-1.5 rounded bg-amber-400 text-[#1b3a2a] text-xs font-semibold hover:bg-amber-300"
              >
                {isFirebaseConfigured()
                  ? "Enable Push Notifications"
                  : "Enable Browser Alerts"}
              </button>
            )}
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-900 text-emerald-50 text-xs font-medium hover:bg-emerald-800"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>
        </div>

        {pushMessage && (
          <div className="mb-4 p-2.5 rounded bg-white/90 text-stone-800 text-xs font-medium shadow">
            {pushMessage}
          </div>
        )}

        {fetching ? (
          <p className="text-sm text-emerald-100">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <div className="bg-black/25 text-emerald-100 p-6 rounded-lg border border-emerald-200/15 text-sm">
            No notifications yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleOpenNotification(n)}
                className={`p-4 rounded-sm border shadow cursor-pointer transition-colors ${
                  n.is_read
                    ? "bg-[#fef9c3]/80 border-[#fde047]/60 text-stone-700"
                    : "bg-[#fef08a] border-[#fde047] text-stone-900 ring-2 ring-amber-400"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h2 className="font-bold text-sm">{n.title}</h2>
                  {!n.is_read && (
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-red-600 text-white">
                      New
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-700 line-clamp-2">{n.message}</p>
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
        onDelete={async (n) => {
          if (!window.confirm(`Delete "${n.title}"?`)) return;
          await apiRequest(`/notices/${n.id}`, { method: "DELETE" });
          setSelectedNotice(null);
          loadNotifications();
        }}
      />
    </div>
  );
}
