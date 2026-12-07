import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Check, Copy, UserPlus } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function AdminManage() {
  const { user, loading } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      const [adminsData, invData] = await Promise.all([
        apiRequest("/admin/users"),
        apiRequest("/admin/invitations"),
      ]);
      setAdmins(adminsData.admins || []);
      setInvitations(invData.invitations || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (user?.role === "admin") {
      loadData();
    }
  }, [user]);

  if (loading) {
    return <div className="flex-1 corkboard-surface p-6 text-emerald-100">Loading...</div>;
  }

  if (!user || user.role !== "admin") {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleInvite() {
    setError("");
    setCreating(true);
    try {
      const data = await apiRequest("/admin/invitations", { method: "POST" });
      setInvitations((prev) => [data.invitation, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  function handleCopy(inv) {
    navigator.clipboard.writeText(inv.invite_url);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#fef9c3] text-stone-800 rounded-sm border border-[#fde047] shadow-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h1 className="text-xl font-bold">Admin Management</h1>
              <p className="text-xs text-stone-600">
                Generate single-use invitation links for additional administrators or teachers.
              </p>
            </div>
            <button
              type="button"
              onClick={handleInvite}
              disabled={creating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded bg-[#1b3a2a] text-emerald-50 text-sm font-semibold hover:bg-[#244d38] disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              {creating ? "Generating..." : "Invite Admin / Teacher"}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-2.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs">
              {error}
            </div>
          )}

          <h2 className="text-sm font-bold uppercase tracking-wider text-stone-600 mb-2">
            Invitation Links
          </h2>
          {invitations.length === 0 ? (
            <p className="text-xs text-stone-600">No invitations generated yet.</p>
          ) : (
            <div className="space-y-2">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded bg-white/80 border border-stone-200 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-semibold uppercase text-[10px] mr-2 ${
                        inv.status === "pending"
                          ? "bg-emerald-100 text-emerald-800"
                          : inv.status === "used"
                          ? "bg-stone-200 text-stone-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {inv.status}
                    </span>
                    <span className="font-mono text-stone-700 break-all">{inv.invite_url}</span>
                  </div>
                  {inv.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => handleCopy(inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-stone-800 text-white hover:bg-stone-700"
                    >
                      {copiedId === inv.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy Link
                        </>
                      )}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#fef3c7] text-stone-800 rounded-sm border border-[#fde68a] shadow-xl p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-stone-600 mb-3">
            Authorized Admins & Teachers ({admins.length})
          </h2>
          <div className="space-y-2 text-xs">
            {admins.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between p-2.5 rounded bg-white/80 border border-stone-200"
              >
                <div>
                  <span className="font-semibold text-sm">{a.full_name}</span>
                  <span className="text-stone-500 ml-2">{a.email}</span>
                </div>
                <span className="font-mono text-stone-600">{a.employee_id || "ADMIN"}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
