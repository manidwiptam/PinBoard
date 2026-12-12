import { useState } from "react";
import { Navigate } from "react-router-dom";
import { KeyRound, User } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, loading } = useAuth();
  const [form, setForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  async function handleChangePassword(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.new_password !== form.confirm_password) {
      setError("New passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest("/auth/password", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setSuccess(data.message || "Password updated successfully.");
      setForm({ current_password: "", new_password: "", confirm_password: "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8 flex justify-center">
      <div className="w-full max-w-lg space-y-6 self-start">
        <div className="bg-[#bae6fd] text-stone-800 rounded-sm border border-[#7dd3fc] shadow-2xl p-6 sm:p-8 relative">
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-600 border-2 border-red-200 shadow" />

          <div className="flex items-center gap-2.5 mb-5">
            <User className="w-6 h-6 text-emerald-900" />
            <h1 className="text-2xl font-bold">Profile &amp; Settings</h1>
          </div>

          <dl className="space-y-3 text-sm bg-white/75 rounded p-4 border border-black/10">
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-stone-500">Full Name</dt>
              <dd className="font-semibold">{user.full_name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-stone-500">Email</dt>
              <dd className="font-semibold">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-stone-500">Role</dt>
              <dd className="font-semibold uppercase text-xs px-2 py-0.5 rounded bg-emerald-900 text-white">
                {user.role}
              </dd>
            </div>
            {user.role === "student" ? (
              <>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-stone-500">Student ID</dt>
                  <dd className="font-mono font-semibold">{user.student_id}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-medium text-stone-500">Academic Year</dt>
                  <dd className="font-semibold">Year {user.academic_year}</dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between gap-4">
                <dt className="font-medium text-stone-500">Employee ID</dt>
                <dd className="font-mono font-semibold">{user.employee_id || "ADMIN"}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="bg-[#fef9c3] text-stone-800 rounded-sm border border-[#fde047] shadow-2xl p-6 sm:p-8 relative">
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-600 border-2 border-red-200 shadow" />

          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-5 h-5 text-emerald-900" />
            <h2 className="text-lg font-bold">Change Password</h2>
          </div>

          {error && (
            <div className="mb-3 p-2.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs font-medium">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-3 p-2.5 rounded bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-medium">
              {success}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3 text-sm">
            <div>
              <label className="block font-medium mb-1">Current Password</label>
              <input
                type="password"
                required
                value={form.current_password}
                onChange={(e) => setForm({ ...form, current_password: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.new_password}
                onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded bg-[#1b3a2a] text-emerald-50 font-semibold hover:bg-[#244d38] disabled:opacity-60 transition-colors"
            >
              {submitting ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
