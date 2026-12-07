import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const YEARS = [
  { value: 1, label: "1st Year" },
  { value: 2, label: "2nd Year" },
  { value: 3, label: "3rd Year" },
  { value: 4, label: "4th Year" },
];

export default function StudentRegister() {
  const { registerStudent } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    student_id: "",
    academic_year: 1,
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await registerStudent({
        ...form,
        academic_year: Number(form.academic_year),
      });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 corkboard-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#fef9c3] text-stone-800 rounded-sm border border-[#fde047] shadow-2xl p-6 sm:p-8 relative">
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-600 border-2 border-red-200 shadow" />

        <h1 className="text-2xl font-bold mb-1">Student Registration</h1>
        <p className="text-xs text-stone-600 mb-5">
          Create your PinBoard student account to view notices for your academic year.
        </p>

        {error && (
          <div className="mb-4 p-2.5 rounded bg-red-100 border border-red-300 text-red-800 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block font-medium mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              placeholder="Aarav Sharma"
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
              placeholder="student@college.edu"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Student ID / Roll No.</label>
              <input
                type="text"
                required
                value={form.student_id}
                onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                placeholder="CS2026-042"
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Academic Year</label>
              <select
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {YEARS.map((y) => (
                  <option key={y.value} value={y.value}>
                    {y.label}
                  </option>
                ))}
              </select>
            </div>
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

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded bg-[#1b3a2a] text-emerald-50 font-semibold hover:bg-[#244d38] disabled:opacity-60 transition-colors"
          >
            {submitting ? "Creating account..." : "Register as Student"}
          </button>
        </form>

        <p className="mt-4 text-xs text-center text-stone-600">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-emerald-900 underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
