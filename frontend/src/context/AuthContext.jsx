import { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getStoredToken, setStoredToken } from "../api/client";
import { syncFcmIfGranted } from "../services/fcm";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  useEffect(() => {
    function syncSession() {
      const token = getStoredToken();
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      apiRequest("/auth/me")
        .then((data) => {
          setUser(data.user);
          syncFcmIfGranted();
        })
        .catch(() => {
          setStoredToken(null);
          setUser(null);
        })
        .finally(() => setLoading(false));
    }

    if (getStoredToken()) {
      syncSession();
    }

    function handleStorage(e) {
      if (e.key === "pinboard_token") {
        syncSession();
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  async function login(email, password) {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.access_token);
    setUser(data.user);
    syncFcmIfGranted();
    return data.user;
  }

  async function adminLogin(email, password) {
    const data = await apiRequest("/auth/admin/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(data.access_token);
    setUser(data.user);
    return data.user;
  }

  async function registerStudent(payload) {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setStoredToken(data.access_token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    setStoredToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, adminLogin, registerStudent, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
