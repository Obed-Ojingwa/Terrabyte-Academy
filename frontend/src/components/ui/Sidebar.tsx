"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { cn } from "@/lib/utils";
import whiteLogo from "@/app/public/logo_white.png";
import { LayoutDashboard, BookOpen, FileText, Trophy, Award, Users, CreditCard, Settings, LogOut, BarChart2, BarChart3, CheckSquare, Newspaper, User, Menu, X, ClipboardCheck } from "lucide-react";

type NavItem = { label: string; icon: LucideIcon; href: string };

const navMap: Record<string, NavItem[]> = {
  student: [
    { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard/student" },
    { label: "My Courses", icon: BookOpen, href: "/dashboard/student/courses" },
    { label: "Learning", icon: BookOpen, href: "/dashboard/student/learning" },
    { label: "Assignments", icon: FileText, href: "/dashboard/student/assignments" },
    { label: "Exams", icon: Trophy, href: "/dashboard/student/exams" },
    { label: "Certificates", icon: Award, href: "/dashboard/student/certificates" },
    { label: "Forum", icon: Users, href: "/dashboard/student/forum" },
    { label: "Profile", icon: User, href: "/dashboard/student/profile" },
  ],
  tutor: [
    { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard/tutor" },
    { label: "My Courses", icon: BookOpen, href: "/dashboard/tutor/courses" },
    { label: "Assignments", icon: FileText, href: "/dashboard/tutor/assignments" },
    { label: "Exams", icon: Trophy, href: "/dashboard/tutor/exams" },
    { label: "Submissions", icon: CheckSquare, href: "/dashboard/tutor/submissions" },
  ],
  admin: [
    { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard/admin" },
    { label: "Courses", icon: BookOpen, href: "/dashboard/admin/courses" },
    { label: "Applications", icon: ClipboardCheck, href: "/dashboard/admin/applications" },
    { label: "Students", icon: Users, href: "/dashboard/admin/students" },
    { label: "Student progress", icon: BarChart3, href: "/dashboard/admin/students/progress" },
    { label: "Exams", icon: Trophy, href: "/dashboard/tutor/exams" },
    { label: "Published Blog and Event", icon: Newspaper, href: "/dashboard/admin/content?tab=blog" },
    { label: "Manage payment and certificate", icon: CreditCard, href: "/dashboard/admin/content?tab=payments" },
    { label: "Meet the Team", icon: Users, href: "/dashboard/admin/team" },
  ],
  super_admin: [
    { label: "Overview", icon: BarChart2, href: "/dashboard/superadmin" },
    { label: "Admins", icon: Users, href: "/dashboard/superadmin/admins" },
    { label: "Analytics", icon: BarChart2, href: "/dashboard/superadmin/analytics" },
    { label: "Students", icon: Users, href: "/dashboard/admin/students" },
    { label: "Courses", icon: BookOpen, href: "/dashboard/admin/courses" },
    { label: "Exams", icon: Trophy, href: "/dashboard/tutor/exams" },
    { label: "Published Blog and Event", icon: Newspaper, href: "/dashboard/admin/content?tab=blog" },
    { label: "Manage payment and certificate", icon: CreditCard, href: "/dashboard/admin/content?tab=payments" },
    { label: "Meet the Team", icon: Users, href: "/dashboard/admin/team" },
    { label: "Settings", icon: Settings, href: "/dashboard/superadmin/settings" },
  ],
};

function DashboardLogo() {
  return (
    <Link href="/" aria-label="Terrabyte Academy home" className="inline-flex items-center">
      <Image
        src={whiteLogo}
        alt="Terrabyte Academy"
        width={180}
        height={43}
        priority
        className="h-9 w-auto object-contain"
      />
    </Link>
  );
}

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const role = user?.role.name || "student";
  const navItems = navMap[role] || navMap.student;
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const handleLogout = () => { logout(); router.push("/auth/login"); };


  return (
    <>
      <button type="button" onClick={() => setMenuOpen(true)} className="fixed left-4 top-5 z-40 rounded-xl bg-[#15213d] p-2.5 text-white shadow-lg md:hidden" aria-label="Open dashboard menu">
        <Menu size={20} />
      </button>
      <div className={`fixed inset-0 z-50 bg-slate-950/45 transition-opacity duration-300 md:hidden ${menuOpen ? "visible opacity-100" : "invisible opacity-0"}`} onClick={() => setMenuOpen(false)} aria-hidden="true">
        <aside className={`h-full w-[min(17rem,86vw)] bg-[#101b36] shadow-2xl transition-transform duration-300 ease-out ${menuOpen ? "translate-x-0" : "-translate-x-full"}`} onClick={(event) => event.stopPropagation()}>
          <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-5">
            <DashboardLogo />
            <button type="button" onClick={() => setMenuOpen(false)} className="rounded-xl p-2 text-white/70 hover:bg-white/[0.08] hover:text-white" aria-label="Close dashboard menu"><X size={20} /></button>
          </div>
          <SidebarContent navItems={navItems} pathname={pathname} role={role} user={user} onLogout={handleLogout} />
        </aside>
      </div>
      <aside className="hidden h-full w-56 shrink-0 flex-col border-r border-white/[0.06] bg-[#101b36] md:flex">
      <div className="border-b border-white/[0.08] px-5 py-5">
        <DashboardLogo />
      </div>
        <SidebarContent navItems={navItems} pathname={pathname} role={role} user={user} onLogout={handleLogout} />
    </aside>
    </>
  );
}

function SidebarContent({ navItems, pathname, role, user, onLogout }: { navItems: NavItem[]; pathname: string; role: string; user: ReturnType<typeof useAuthStore.getState>["user"]; onLogout: () => void }) {
  const searchParams = useSearchParams();
  const contentTab = searchParams.get("tab");

  const isActiveItem = (label: string, href: string) => {
    if (label === "Published Blog and Event") {
      return pathname === "/dashboard/admin/blog"
        || pathname === "/dashboard/admin/events"
        || (pathname === "/dashboard/admin/content" && (!contentTab || contentTab === "blog" || contentTab === "events"));
    }
    if (label === "Manage payment and certificate") {
      return pathname === "/dashboard/admin/payments"
        || pathname === "/dashboard/admin/certificates"
        || (pathname === "/dashboard/admin/content" && (contentTab === "payments" || contentTab === "certificates"));
    }
    return pathname === href;
  };

  return (
    <>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        <p className="mb-2 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">{role.replace("_", " ")}</p>
        {navItems.map(({ label, icon: Icon, href }) => {
          const active = isActiveItem(label, href);
          return (
            <Link
              key={href + label}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-all",
                active
                  ? "bg-[#2858df] font-semibold text-white shadow-[0_6px_16px_rgba(27,75,205,0.28)]"
                  : "text-slate-300/75 hover:bg-white/[0.07] hover:text-white",
              )}
            >
              <Icon size={16} className="shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/[0.08] p-4">
        <div className="mb-3 flex items-center gap-3 px-1">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{user?.first_name?.[0]}{user?.last_name?.[0]}</div>
          )}
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-white">{user?.first_name} {user?.last_name}</p><p className="truncate text-[10px] text-white/45">{user?.email}</p></div>
        </div>
        <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white"><LogOut size={14} /> Sign out</button>
      </div>
    </>
  );
}
