const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export function getStoredToken() {
  return localStorage.getItem("pinboard_token");
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem("pinboard_token", token);
  } else {
    localStorage.removeItem("pinboard_token");
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.msg || "Request failed");
  }
  return data;
}
