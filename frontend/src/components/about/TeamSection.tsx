"use client";

import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import api from "@/lib/api";
import type { TeamMember } from "@/types/team";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function TeamSection() {
  const { data: team = [], isLoading, isError } = useQuery<TeamMember[]>({
    queryKey: ["public-team"],
    queryFn: async () => (await api.get("/team/")).data,
    staleTime: 5 * 60 * 1000,
  });

  return (
    <section className="relative overflow-hidden border-t border-slate-200/60 bg-gradient-to-b from-slate-50 to-white px-6 py-20 md:px-12">
      <div className="pointer-events-none absolute -right-36 top-12 h-80 w-80 rounded-full bg-blue-100/70 blur-3xl" />
      <div className="relative mx-auto max-w-7xl">
        <div className="mb-12 flex flex-col items-center text-center">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-brand-600 shadow-sm">
            <Users size={14} aria-hidden="true" />
            The People
          </span>
          <h2 className="text-4xl font-black tracking-tight text-slate-950">Meet the Team</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
            Get to know the people dedicated to helping learners build skills and careers.
          </p>
        </div>

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading team profiles">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="aspect-[4/3] animate-pulse rounded-2xl bg-slate-100" />
                <div className="space-y-3 p-3">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <p role="alert" className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-center text-sm text-rose-700">
            We couldn&apos;t load the team profiles right now. Please try again later.
          </p>
        ) : team.length === 0 ? (
          <p className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white/80 px-5 py-8 text-center text-sm text-slate-500">
            Our team profiles are being updated. Please check back soon.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {team.map((member) => (
              <article
                key={member.id}
                className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-3 shadow-[0_12px_35px_rgba(15,23,42,0.05)] transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_22px_55px_rgba(15,23,42,0.12)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 via-slate-100 to-indigo-100">
                  {member.image_url ? (
                    <img
                      src={member.image_url}
                      alt={member.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_top_right,rgba(91,163,232,0.35),transparent_55%),linear-gradient(135deg,#eaf3ff,#f8fafc_55%,#e0e7ff)]">
                      <span className="grid size-24 place-items-center rounded-[2rem] border border-white/80 bg-white/75 text-3xl font-black tracking-wide text-brand-700 shadow-xl shadow-blue-900/10 backdrop-blur">
                        {initials(member.name)}
                      </span>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 shadow-sm backdrop-blur">
                    {member.department}
                  </span>
                </div>
                <div className="px-3 pb-3 pt-4">
                  <h3 className="text-base font-extrabold text-slate-950">{member.name}</h3>
                  <p className="mt-1 text-xs font-bold leading-5 text-brand-600">{member.role}</p>
                  <p className="mt-3 line-clamp-4 min-h-[4.5rem] text-xs leading-5 text-slate-600">{member.details}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
