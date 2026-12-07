import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";
import NoticeForm from "../components/NoticeForm";

export default function EditNotice() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.role === "admin") {
      apiRequest(`/notices/${id}`)
        .then((data) => setNotice(data.notice))
        .catch((err) => setError(err.message));
    }
  }, [id, user]);

  if (loading) return null;
  if (!user || user.role !== "admin") {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleUpdate(formData) {
    setSubmitting(true);
    try {
      await apiRequest(`/notices/${id}`, {
        method: "PUT",
        body: formData,
      });
      navigate("/");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 corkboard-surface p-4 sm:p-8 flex justify-center">
      <div className="w-full max-w-2xl bg-[#fef3c7] text-stone-800 rounded-sm border border-[#fde68a] shadow-2xl p-6 sm:p-8 self-start">
        <h1 className="text-2xl font-bold mb-1">Edit Notice</h1>
        <p className="text-xs text-stone-600 mb-5">
          Update notice content, visibility, or attachment.
        </p>
        {error ? (
          <p className="text-sm text-red-700">{error}</p>
        ) : !notice ? (
          <p className="text-sm text-stone-600">Loading notice...</p>
        ) : (
          <NoticeForm
            initialData={notice}
            onSubmit={handleUpdate}
            submitting={submitting}
            submitLabel="Save Changes"
          />
        )}
      </div>
    </div>
  );
}
