import { X, Pin, Paperclip, Calendar, Users, Pencil, Trash2 } from "lucide-react";
import { getStoredToken } from "../api/client";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

const COLOR_BG = {
  yellow: "bg-[#fef9c3]",
  pink: "bg-[#fce7f3]",
  blue: "bg-[#e0f2fe]",
  cream: "bg-[#fef3c7]",
};

export default function NoticeModal({ notice, user, onClose, onEdit, onDelete, onTogglePin }) {
  if (!notice) return null;

  const bgClass = COLOR_BG[notice.color] || COLOR_BG.yellow;
  const isAdmin = user?.role === "admin";

  async function handleDownload(attachment) {
    const token = getStoredToken();
    const res = await fetch(
      `${API_BASE}/notices/${notice.id}/attachments/${attachment.id}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = attachment.original_filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-lg rounded-md border border-black/15 shadow-2xl p-6 text-stone-800 ${bgClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notice"
          className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-black/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-wrap items-center gap-2 mb-3 pr-8">
          <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-black/10">
            {notice.category || "General"}
          </span>
          {notice.is_pinned && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-red-600 text-white">
              <Pin className="w-3 h-3" />
              Pinned
            </span>
          )}
          {notice.priority && notice.priority !== "normal" && (
            <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-amber-600 text-white">
              {notice.priority}
            </span>
          )}
        </div>

        <h2 className="text-xl font-bold leading-snug mb-3">{notice.title}</h2>

        <p className="text-sm text-stone-700 whitespace-pre-line leading-relaxed mb-5">
          {notice.description}
        </p>

        <div className="space-y-1.5 text-xs text-stone-600 border-t border-black/10 pt-3">
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5" />
            <span>Audience: {notice.target_years_label || "All Years"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              Posted: {notice.created_date}
              {notice.expires_date ? ` • Expires: ${notice.expires_date}` : ""}
            </span>
          </div>
        </div>

        {notice.attachments?.length > 0 && (
          <div className="mt-4 pt-3 border-t border-black/10 flex flex-wrap gap-2">
            {notice.attachments.map((att) => (
              <button
                key={att.id}
                type="button"
                onClick={() => handleDownload(att)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-stone-800 text-white text-xs font-medium hover:bg-stone-700 transition-colors"
              >
                <Paperclip className="w-3.5 h-3.5" />
                Download {att.original_filename}
              </button>
            ))}
          </div>
        )}

        {isAdmin && (
          <div className="mt-4 pt-3 border-t border-black/10 flex flex-wrap items-center justify-end gap-2">
            {onTogglePin && (
              <button
                type="button"
                onClick={() => onTogglePin(notice)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium ${
                  notice.is_pinned
                    ? "bg-amber-600 text-white hover:bg-amber-700"
                    : "bg-stone-800 text-white hover:bg-stone-700"
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
                {notice.is_pinned ? "Unpin" : "Pin Notice"}
              </button>
            )}
            <button
              type="button"
              onClick={() => onEdit(notice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-900 text-white text-xs font-medium hover:bg-emerald-800"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(notice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
