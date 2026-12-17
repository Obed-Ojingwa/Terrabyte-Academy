"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { WHATSAPP_URL } from "@/lib/contact";

export default function WhatsAppFloat() {
  const pathname = usePathname();
  const isDashboard = pathname.startsWith("/dashboard");
  const isStudentDashboard = pathname.startsWith("/dashboard/student");
  const isEventsPage = pathname === "/public/events";
  const hideWidgetOnSmallScreen = ["/auth/register", "/auth/login"].includes(pathname);

  if ((isDashboard && !isStudentDashboard) || isEventsPage) return null;

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Terrabyte Academy on WhatsApp"
      className={`fixed bottom-4 right-4 z-40 items-center gap-3 rounded-full bg-[#25D366] p-2.5 text-white shadow-[0_12px_35px_rgba(37,211,102,0.38)] ring-1 ring-white/70 transition duration-200 hover:scale-105 hover:bg-[#20bd5a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40 sm:bottom-6 sm:right-6 sm:px-4 sm:py-3 ${
        hideWidgetOnSmallScreen ? "hidden sm:inline-flex" : "inline-flex"
      }`}
    >
      <span className="grid size-11 place-items-center rounded-full bg-white/15">
        <MessageCircle size={23} strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span className="hidden pr-2 text-left sm:block">
        <span className="block text-sm font-bold leading-tight">Chat with us</span>
        <span className="mt-0.5 block text-[11px] text-white/85">WhatsApp support</span>
      </span>
    </a>
  );
}
