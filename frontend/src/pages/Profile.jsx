import { Navigate } from "react-router-dom";
import { User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8 flex justify-center">
      <div className="w-full max-w-lg bg-[#bae6fd] text-stone-800 rounded-sm border border-[#7dd3fc] shadow-2xl p-6 sm:p-8 self-start relative">
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-red-600 border-2 border-red-200 shadow" />

        <div className="flex items-center gap-2.5 mb-5">
          <User className="w-6 h-6 text-emerald-900" />
          <h1 className="text-2xl font-bold">Profile & Settings</h1>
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
    </div>
  );
}
