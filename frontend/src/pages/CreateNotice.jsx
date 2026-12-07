import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import NoticeForm from "../components/NoticeForm";

export default function CreateNotice() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  if (loading) return null;
  if (!user || user.role !== "admin") {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleCreate(formData) {
    setSubmitting(true);
    try {
      await apiRequest("/notices", {
        method: "POST",
        body: formData,
      });
      navigate("/");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8 flex justify-center">
      <div className="w-full max-w-2xl bg-[#fef9c3] text-stone-800 rounded-sm border border-[#fde047] shadow-2xl p-6 sm:p-8 self-start">
        <h1 className="text-2xl font-bold mb-1">Pin New Notice</h1>
        <p className="text-xs text-stone-600 mb-5">
          Publish a new campus announcement to the corkboard.
        </p>
        <NoticeForm
          onSubmit={handleCreate}
          submitting={submitting}
          submitLabel="Publish Notice"
        />
      </div>
    </div>
  );
}
