"use client";

import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import PublicHeader from "@/components/ui/PublicHeader";

export default function PublicEventsPage() {
  const { data: events = [] } = useQuery({ queryKey: ["public-events"], queryFn: async () => (await api.get("/events")).data });

  return (
    <div className="page-light min-h-screen pt-20 px-6 py-24 text-slate-950">
      <PublicHeader />
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-400">Upcoming Events</p>
        <h1 className="mt-3 text-4xl font-black">Join our live sessions and workshops</h1>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {events.map((event: any) => (
            <article key={event.id} className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-950">{event.title}</h2>
              {event.type && <p className="mt-1 text-sm font-medium text-brand-600">{event.type}</p>}
              <p className="mt-3 text-sm text-slate-600">{event.description ?? "Learn with Terrabyte Academy."}</p>
              <div className="mt-4 text-sm text-brand-500">{new Date(event.start_date).toLocaleString("en-NG")}</div>
              {event.end_date && <div className="mt-1 text-sm text-slate-500">Ends {new Date(event.end_date).toLocaleString("en-NG")}</div>}
              <div className="mt-2 text-sm text-slate-500">{event.is_online ? "Online" : event.location || "In person"}</div>
              {event.link && <a href={event.link} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:underline">Join or register →</a>}
            </article>
          ))}
          {!events.length && <p className="text-slate-500 md:col-span-2">No upcoming events have been posted yet. Please check back soon.</p>}
        </div>
      </div>
    </div>
  );
}
