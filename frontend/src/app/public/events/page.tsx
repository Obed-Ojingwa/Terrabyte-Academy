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
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-600">Terrabyte Academy · Events</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight">Join our live sessions and workshops</h1>
        <p className="mt-3 max-w-2xl text-slate-600">Discover upcoming webinars, practical workshops, and academy events.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {events.map((event: any) => (
            <article key={event.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10">
              {event.image_url ? (
                <img src={event.image_url} alt={`${event.title} event`} className="h-56 w-full object-cover" />
              ) : (
                <div className="grid h-56 place-items-center bg-gradient-to-br from-[#071733] via-[#10356c] to-brand-500">
                  <span className="text-lg font-black uppercase tracking-[0.25em] text-white/80">Terrabyte Events</span>
                </div>
              )}
              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-brand-700">{event.type || "Academy event"}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{event.is_online ? "Online" : "In person"}</span>
                </div>
                <h2 className="mt-3 text-xl font-bold text-slate-950">{event.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{event.description ?? "Learn with Terrabyte Academy."}</p>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <div className="text-sm font-semibold text-brand-700">{new Date(event.start_date).toLocaleString("en-NG")}</div>
                  {event.end_date && <div className="mt-1 text-xs text-slate-500">Ends {new Date(event.end_date).toLocaleString("en-NG")}</div>}
                  {!event.is_online && event.location && <div className="mt-2 text-sm text-slate-600">{event.location}</div>}
                  {event.link && <a href={event.link} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">Join or register →</a>}
                </div>
              </div>
            </article>
          ))}
          {!events.length && <p className="text-slate-500 md:col-span-2">No upcoming events have been posted yet. Please check back soon.</p>}
        </div>
      </div>
    </div>
  );
}
