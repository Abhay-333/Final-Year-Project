import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { AuthContext } from "./authContext";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    async function bootstrapSession() {
      try {
        const data = await apiFetch("/auth/me");
        if (!ignore) {
          setUser(data.user);
        }
      } catch {
        if (!ignore) {
          setUser(null);
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    bootstrapSession();

    return () => {
      ignore = true;
    };
  }, []);

  async function register(payload) {
    const data = await apiFetch("/auth/register", {
      method: "POST",
      body: payload,
    });
    setUser(data.user);
    return data;
  }

  async function login(payload) {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: payload,
    });
    setUser(data.user);
    return data;
  }

  async function adminLogin(payload) {
    const data = await apiFetch("/auth/admin/login", {
      method: "POST",
      body: payload,
    });
    setUser(data.user);
    return data;
  }

  async function logout() {
    await apiFetch("/auth/logout", { method: "POST" });
    setUser(null);
  }

  async function updateProfile(payload) {
    const data = await apiFetch("/auth/me", {
      method: "PATCH",
      body: payload,
    });
    setUser(data.user);
    return data.user;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        setUser,
        register,
        login,
        adminLogin,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
