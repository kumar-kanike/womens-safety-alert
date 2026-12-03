/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Store token in localStorage for persistence - use effect to avoid SSR issues
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    if (storedToken) {
      try {
        const payload = JSON.parse(atob(storedToken.split('.')[1]));
        const initialUser = {
          id: payload.userId,
          email: "",
          name: "",
        };
        // Set user and loading asynchronously to avoid cascading renders warning
        Promise.resolve().then(() => {
          setUser(initialUser);
          setLoading(false);
        });
      } catch {
        localStorage.removeItem("token");
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback((tokenData) => {
    const { token, user: userData } = tokenData;

    localStorage.setItem("token", token);
    setUser(userData);
    setLoading(false);

    navigate("/dashboard", { replace: true });
  }, [navigate]);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setUser(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  const register = useCallback((tokenData) => {
    const { token, user: userData } = tokenData;

    localStorage.setItem("token", token);
    setUser(userData);
    setLoading(false);

    navigate("/dashboard", { replace: true });
  }, [navigate]);

  const value = {
    user,
    loading,
    login,
    logout,
    register,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}