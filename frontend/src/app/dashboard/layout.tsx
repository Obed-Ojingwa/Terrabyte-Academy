"use client";
import axios from "axios";
import { useAuthStore } from "@/store/authStore";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { toast } from "react-hot-toast";
import api from "@/lib/api";
import Sidebar from "@/components/ui/Sidebar";

const roleRouteMap: Record<string, RegExp[]> = {
  student: [/^\/dashboard\/student(\/|$)/],
  tutor: [/^\/dashboard\/tutor(\/|$)/],
  admin: [/^\/dashboard\/admin(\/|$)/, /^\/dashboard\/tutor\/exams$/],
  super_admin: [/^\/dashboard\/superadmin(\/|$)/, /^\/dashboard\/admin\/(payments|applications|courses|content|blog|events|students|team)(\/|$)/, /^\/dashboard\/tutor\/exams$/],
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, logout, user } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/auth/login");
      return;
    }

    let isMounted = true;
    const verifySession = async () => {
      try {
        await api.get("/users/me");
      } catch (error) {
        if (!isMounted) return;
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          logout();
          router.replace("/auth/login");
          return;
        }
        toast.error("Unable to verify your session. Please try again.");
      }
    };

    verifySession();
    return () => { isMounted = false; };
  }, [isAuthenticated, logout, router]);

  if (!isAuthenticated) return <div className="min-h-screen page-light flex items-center justify-center"><div className="w-8 h-8 border-2 border-slate-300/30 border-t-brand-400 rounded-full animate-spin" /></div>;

  const role = user?.role?.name || "student";
  const firstName = user?.first_name?.trim() || "there";
  const roleLabel = role === "super_admin" ? "Super Admin" : role.charAt(0).toUpperCase() + role.slice(1);
  const allowed = roleRouteMap[role]?.some((pattern) => pattern.test(pathname)) ?? false;
  if (!allowed) {
    return <div className="min-h-screen page-light flex items-center justify-center px-6 text-center"><div className="max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><h1 className="text-xl font-black text-slate-950">Access restricted</h1><p className="mt-2 text-sm text-slate-500">This area is not available for your current role.</p></div></div>;
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 font-sans text-slate-950">
      <Sidebar />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-30 flex min-h-[5.5rem] items-center justify-between border-b border-slate-200 bg-white/95 px-5 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.03)] backdrop-blur sm:px-8 md:px-10">
          <div className="min-w-0 pl-12 md:pl-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
              Welcome back, {firstName}!
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {role === "student"
                ? "Here’s your learning progress overview."
                : `${roleLabel} workspace overview.`}
            </p>
          </div>
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={`${firstName}'s profile`}
              className="ml-4 h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div
              aria-label={`${firstName}'s profile`}
              className="ml-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-800"
            >
              {user?.first_name?.[0]}{user?.last_name?.[0]}
            </div>
          )}
        </header>
        {children}
      </main>
    </div>
  );
}
