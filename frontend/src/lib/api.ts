import axios from "axios";
import Cookies from "js-cookie";
import { useAuthStore } from "@/store/authStore";

const isLocalDevelopment = typeof window !== "undefined"
  && ["localhost", "127.0.0.1"].includes(window.location.hostname);
const fallbackBaseUrl = isLocalDevelopment
  ? "http://localhost:8000/api/v1"
  : "https://terrabyte-academy.onrender.com/api/v1";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || fallbackBaseUrl,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken || Cookies.get("access_token");
  if (token && config?.headers) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let isRefreshing = false;
let refreshQueue: Array<{ resolve: (value?: unknown) => void; reject: (reason?: unknown) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  refreshQueue.forEach((promise) => {
    if (error) promise.reject(error);
    else promise.resolve(token);
  });
  refreshQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      const refresh = Cookies.get("refresh_token");
      if (!refresh) {
        useAuthStore.getState().logout();
        if (typeof window !== "undefined") window.location.href = "/auth/login";
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (token && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api.request(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const { data } = await axios.post(`${api.defaults.baseURL}/auth/refresh`, { refresh_token: refresh });
        Cookies.set("access_token", data.access_token, { expires: 1, sameSite: "lax", path: "/" });
        Cookies.set("refresh_token", data.refresh_token, { expires: 7, sameSite: "lax", path: "/" });
        useAuthStore.getState().setAccessToken(data.access_token);
        processQueue(null, data.access_token);
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${data.access_token}`;
        }
        return api.request(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Only end the session when the server actually rejects the refresh token.
        // Network errors, cold starts, and 5xx responses are transient and must not log users out.
        const refreshStatus = axios.isAxiosError(refreshError) ? refreshError.response?.status : undefined;
        if (refreshStatus === 401 || refreshStatus === 403) {
          useAuthStore.getState().logout();
          if (typeof window !== "undefined") window.location.href = "/auth/login";
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
