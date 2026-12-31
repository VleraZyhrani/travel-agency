import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import { AuthContext } from "./useAuth";
import {
  readSession,
  saveSession,
  tokenExpiry
} from "./session";

function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
  }, []);

  useEffect(() => {
    window.addEventListener("auth:expired", logout);

    return () => {
      window.removeEventListener("auth:expired", logout);
    };
  }, [logout]);

  useEffect(() => {
    if (!session?.token) return;

    const remainingTime =
      tokenExpiry(session.token) - Date.now();

    const timeout = setTimeout(
      logout,
      Math.max(0, remainingTime)
    );

    return () => clearTimeout(timeout);
  }, [session, logout]);

  async function login(email, password) {
    const response = await api.post("/auth/login", {
      email,
      password
    });

    const { token, user } = response.data;

    if (
      !token ||
      !user ||
      !["ADMIN", "CLIENT"].includes(user.role) ||
      !(tokenExpiry(token) > Date.now())
    ) {
      throw new Error(
        "Përgjigjja e autentikimit nuk është valide!"
      );
    }

    const newSession = { token, user };

    saveSession(newSession);
    setSession(newSession);

    return user;
  }

  async function register(fullName, email, password) {
    const response = await api.post("/auth/register", {
      fullName,
      email,
      password
    });

    return response.data;
  }

  async function updateProfile(fullName, email) {
    if (!session?.user) {
      throw new Error("Duhet të kyçeni fillimisht!");
    }

    const response = await api.put(
      `/users/${session.user.id}`,
      {
        fullName,
        email: email.trim().toLowerCase()
      }
    );

    const currentSession = readSession();

    if (!currentSession || currentSession.token !== session.token) {
      throw new Error("Sesioni ka përfunduar!");
    }

    const updatedSession = {
      ...currentSession,
      user: response.data.data
    };

    saveSession(updatedSession);
    setSession(updatedSession);

    return updatedSession.user;
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        token: session?.token ?? null,
        isAuthenticated: Boolean(session),
        isAdmin: session?.user?.role === "ADMIN",
        login,
        register,
        logout,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;