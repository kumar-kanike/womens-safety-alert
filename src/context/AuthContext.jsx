/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentUser } from "../services/api";

const AuthContext = createContext(null);

const parseToken = (token) => {
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
};

const toUser = (u) => ({ id: u._id || u.id, name: u.name || "", email: u.email || "", phone: u.phone || "" });

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem("token"));

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  // Restore the session on page load and load the real profile (name/email) from the server.
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return undefined;

    const payload = parseToken(token);
    if (!payload || (payload.exp && payload.exp * 1000 < Date.now())) {
      localStorage.removeItem("token");
      Promise.resolve().then(() => setLoading(false));
      return undefined;
    }

    let cancelled = false;
    getCurrentUser()
      .then((res) => {
        if (!cancelled) setUser(toUser(res.data || res));
      })
      .catch(() => {
        // A 401 clears the token and fires "logout". On a network error keep the session alive.
        if (!cancelled && localStorage.getItem("token")) {
          setUser({ id: payload.userId, name: "", email: "", phone: "" });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // api.js fires "logout" when the server rejects the token.
  useEffect(() => {
    const onLogout = () => {
      setUser(null);
      navigate("/login", { replace: true });
    };
    window.addEventListener("logout", onLogout);
    return () => window.removeEventListener("logout", onLogout);
  }, [navigate]);

  const startSession = useCallback(
    ({ token, user: userData }) => {
      localStorage.setItem("token", token);
      setUser(userData);
      setLoading(false);
      navigate("/dashboard", { replace: true });
    },
    [navigate]
  );

  const updateUser = useCallback((changes) => {
    setUser((prev) => (prev ? { ...prev, ...changes } : prev));
  }, []);

  const value = useMemo(
    () => ({ user, loading, login: startSession, register: startSession, logout, updateUser, isAuthenticated: !!user }),
    [user, loading, startSession, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
