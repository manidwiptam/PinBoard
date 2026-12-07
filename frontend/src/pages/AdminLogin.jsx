import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AdminLogin() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await adminLogin(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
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
          <h1 className="text-2xl font-bold">Admin / Teacher Login</h1>
        </div>
        <p className="text-xs text-stone-600 mb-5">
          Sign in with your authorized administrator or faculty account.
        </p>

        {error && (
          <div className="mb-4 p-2.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block font-medium mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              placeholder="admin@college.edu"
            />
          </div>

          <div>
            <label className="block font-medium mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded bg-[#1b3a2a] text-emerald-50 font-semibold hover:bg-[#244d38] disabled:opacity-60 transition-colors"
          >
            {submitting ? "Signing in..." : "Sign In as Admin / Teacher"}
          </button>
        </form>

        <p className="mt-4 text-xs text-center text-stone-600">
          Student?{" "}
          <Link to="/login" className="font-semibold text-emerald-900 underline">
            Go to Student Login
          </Link>
        </p>
      </div>
    </div>
  );
}
