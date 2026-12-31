import axios from "axios";
import {
  readSession,
  saveSession
} from "../context/session";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:3000",

  timeout: 15000,

  headers: {
    "Content-Type": "application/json"
  }
});

api.interceptors.request.use(
  (config) => {
    const session = readSession();

    if (
      session?.token &&
      !config.url?.startsWith("/auth/")
    ) {
      config.headers.Authorization =
        `Bearer ${session.token}`;
    }

    return config;
  },

  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,

  (error) => {
    const session = readSession();

    const sentToken =
      error.config?.headers?.Authorization;

    if (
      error.response?.status === 401 &&
      session?.token &&
      sentToken === `Bearer ${session.token}`
    ) {
      saveSession(null);

      window.dispatchEvent(
        new Event("auth:expired")
      );
    }

    return Promise.reject(error);
  }
);

export default api;