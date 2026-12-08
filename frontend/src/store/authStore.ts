import { create } from "zustand";
import { persist } from "zustand/middleware";
import Cookies from "js-cookie";
import type { User } from "@/types/auth";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  accessToken: string | null;
  login: (user: User, access: string, refresh: string) => void;
  setAccessToken: (access: string | null) => void;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      accessToken: null,
      login: (user, access, refresh) => {
        const normalizedUser: User = {
          ...user,
          profile: user.profile ?? {
            id: user.id,
            first_name: user.first_name,
            last_name: user.last_name,
            avatar_url: user.avatar_url,
            phone: user.phone,
          },
        };
        Cookies.remove("access_token", { path: "/auth" });
        Cookies.remove("refresh_token", { path: "/auth" });
        Cookies.set("access_token", access, { expires: 1, sameSite: "lax", path: "/" });
        Cookies.set("refresh_token", refresh, { expires: 7, sameSite: "lax", path: "/" });
        set({ user: normalizedUser, isAuthenticated: true, accessToken: access });
      },
      logout: () => {
        Cookies.remove("access_token", { path: "/" });
        Cookies.remove("refresh_token", { path: "/" });
        Cookies.remove("access_token", { path: "/auth" });
        Cookies.remove("refresh_token", { path: "/auth" });
        set({ user: null, isAuthenticated: false, accessToken: null });
      },
      setAccessToken: (accessToken) => set({ accessToken }),
      updateUser: (data) => set((s) => ({ user: s.user ? { ...s.user, ...data } : null })),
    }),
    {
      name: "terrabyte-auth",
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);
