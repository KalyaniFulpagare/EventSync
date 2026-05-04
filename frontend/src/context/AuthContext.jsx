import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("eventsync-token"));
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function bootstrap() {
      if (!token) {
        setUser(null);
        setReady(true);
        return;
      }

      try {
        const profile = await api("/users/me", { token });
        if (!ignore) {
          setUser(profile);
        }
      } catch {
        localStorage.removeItem("eventsync-token");
        if (!ignore) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!ignore) {
          setReady(true);
        }
      }
    }

    bootstrap();
    return () => {
      ignore = true;
    };
  }, [token]);

  async function login(credentials) {
    const response = await api("/auth/login", {
      method: "POST",
      body: credentials,
    });
    localStorage.setItem("eventsync-token", response.token);
    setToken(response.token);
    setUser(response.user);
    return response;
  }

  async function register(payload) {
    const response = await api("/auth/register", {
      method: "POST",
      body: payload,
    });
    localStorage.setItem("eventsync-token", response.token);
    setToken(response.token);
    setUser(response.user);
    return response;
  }

  function logout() {
    localStorage.removeItem("eventsync-token");
    setToken(null);
    setUser(null);
  }

  async function refreshProfile() {
    if (!token) {
      return null;
    }
    const profile = await api("/users/me", { token });
    setUser(profile);
    return profile;
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        ready,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
