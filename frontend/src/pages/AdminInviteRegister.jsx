import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { apiRequest, setStoredToken } from "../api/client";

export default function AdminInviteRegister() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [inviteError, setInviteError] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    employee_id: "",
    password: "",
    confirm_password: "",
  });
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest(`/admin/invitations/${token}`)
      .then(() => setInviteError(""))
      .catch((err) => setInviteError(err.message))
      .finally(() => setChecking(false));
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");
    if (form.password !== form.confirm_password) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest(`/admin/invitations/${token}/accept`, {
        method: "POST",
        body: JSON.stringify(form),
      });
      setStoredToken(data.access_token);
      window.location.href = "/";
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 corkboard-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#fef3c7] text-stone-800 rounded-sm border border-[#fde68a] shadow-2xl p-6 sm:p-8 relative">
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-600 border-2 border-red-200 shadow" />

        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="w-5 h-5 text-emerald-900" />
          <h1 className="text-xl font-bold">Admin / Teacher Registration</h1>
        </div>
        <p className="text-xs text-stone-600 mb-5">
          Complete your invited faculty or administrator account setup.
        </p>

        {checking ? (
          <p className="text-sm text-stone-600 py-6 text-center">Verifying invitation...</p>
        ) : inviteError ? (
          <div className="space-y-4">
            <div className="p-3 rounded bg-red-100 border border-red-300 text-red-800 text-sm font-medium">
              {inviteError}
            </div>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="w-full py-2 rounded bg-[#1b3a2a] text-emerald-50 text-sm font-semibold"
            >
              Return to Login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
            {submitError && (
              <div className="p-2.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs font-medium">
                {submitError}
              </div>
            )}

            <div>
              <label className="block font-medium mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                placeholder="Dr. Meera Nair"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Email Address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                placeholder="faculty@college.edu"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Teacher ID / Employee ID</label>
              <input
                type="text"
                required
                value={form.employee_id}
                onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                placeholder="FAC-204"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Confirm Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                placeholder="Re-enter password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded bg-[#1b3a2a] text-emerald-50 font-semibold hover:bg-[#244d38] disabled:opacity-60 transition-colors"
            >
              {submitting ? "Activating account..." : "Complete Admin Registration"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
