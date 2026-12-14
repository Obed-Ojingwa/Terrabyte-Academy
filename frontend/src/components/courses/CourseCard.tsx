"use client";

import { useState } from "react";
import Link from "next/link";
import type { Course } from "@/types/course";
import { courseModeLabel } from "@/types/course";
import { formatCurrency } from "@/lib/utils";
import { ArrowRight, Clock, Monitor, MapPin, User } from "lucide-react";
import { cn } from "@/lib/utils";

const modeIcons: Record<string, typeof Monitor> = { online: Monitor, offline: MapPin, physical: MapPin, private: User };
const levelColors: Record<string, string> = { beginner: "bg-green-500/10 text-green-400", intermediate: "bg-yellow-500/10 text-yellow-400", advanced: "bg-red-500/10 text-red-400" };

export default function CourseCard({ course, variant = "default" }: { course: Course; variant?: "default" | "catalog" }) {
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
  const ModeIcon = modeIcons[course.mode] ?? Monitor;
  const hasThumbnail = Boolean(course.thumbnail_url && course.thumbnail_url !== failedThumbnailUrl);
  if (variant === "catalog") {
    const level = course.level || "All levels";
    const levelLabel = level.charAt(0).toUpperCase() + level.slice(1);
    const tutorName = course.tutor
      ? `${course.tutor.first_name} ${course.tutor.last_name}`.trim()
      : null;

    return (
      <Link href={`/public/courses/${course.id}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(15,23,42,0.1)]">
        <div className="relative aspect-[1.55] overflow-hidden bg-slate-100">
          {hasThumbnail ? (
            <img
              src={course.thumbnail_url ?? undefined}
              alt={`${course.title} course`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              onError={() => setFailedThumbnailUrl(course.thumbnail_url ?? null)}
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-50 via-slate-100 to-indigo-100">
              <span className="text-4xl font-semibold text-blue-800/35">
                {course.category?.slice(0, 1) || "T"}
              </span>
            </div>
          )}
          <span className="absolute bottom-3 right-3 rounded-md bg-white/95 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-slate-800 shadow-sm">
            {levelLabel}{course.duration_weeks ? ` · ${course.duration_weeks} weeks` : ""}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-slate-700">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
            {course.category || "Technology"}
          </div>
          <h2 className="mt-2 line-clamp-2 min-h-10 text-sm font-bold leading-5 text-slate-950 transition group-hover:text-blue-800">
            {course.title}
          </h2>
          {tutorName && (
            <p className="mt-1 truncate text-[11px] text-slate-500">Led by {tutorName}</p>
          )}
          <p className="mt-2 line-clamp-2 min-h-8 text-[11px] leading-4 text-slate-600">
            {course.description || `${courseModeLabel(course.mode)}${course.duration_weeks ? ` · ${course.duration_weeks}-week course` : ""}`}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-3 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <ModeIcon size={12} aria-hidden="true" />
              {courseModeLabel(course.mode)}
            </span>
            {course.duration_weeks ? (
              <span className="inline-flex items-center gap-1">
                <Clock size={12} aria-hidden="true" />
                {course.duration_weeks} weeks
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 px-3.5 py-3 sm:px-4">
          <span className="text-sm font-bold text-slate-950">
            {course.price === 0 ? "Free" : formatCurrency(course.price)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[10px] font-semibold text-slate-800 transition group-hover:border-blue-700 group-hover:bg-blue-700 group-hover:text-white">
            View course <ArrowRight size={12} aria-hidden="true" />
          </span>
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/public/courses/${course.id}`} className="group block">
      <div className="bg-[#071428] border border-white/[0.07] hover:border-brand-500/40 rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/50">
        <div className="h-40 bg-gradient-to-br from-brand-900 to-[#020a16] flex items-center justify-center relative overflow-hidden">
          {hasThumbnail ? (
            <img
              src={course.thumbnail_url ?? undefined}
              alt={`${course.title} course thumbnail`}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
              onError={() => setFailedThumbnailUrl(course.thumbnail_url ?? null)}
            />
          ) : (
            <span className="text-5xl opacity-40">{course.category === "Geographic Information Systems" ? "🔐" : course.category === "Data Science" ? "📊" : course.category === "Surveying" ? "☁️" : course.category === "Autocad" ? "🎨" : "💻"}</span>
          )}
          <div className="absolute top-3 right-3"><span className={cn("text-[10px] font-semibold px-2 py-1 rounded-full", levelColors[course.level || ""] || "bg-white/10 text-white/50")}>{course.level || "All levels"}</span></div>
          {course.category && <div className="absolute bottom-3 left-3"><span className="text-[10px] text-brand-400 font-semibold uppercase tracking-wider drop-shadow">{course.category}</span></div>}
        </div>
        <div className="p-5">
          <h3 className="font-bold text-white text-sm leading-snug mb-3 line-clamp-2 group-hover:text-brand-300 transition-colors">{course.title}</h3>
          <div className="flex items-center gap-3 text-[11px] text-white/35 mb-4">
            <span className="flex items-center gap-1"><ModeIcon size={11} /> {courseModeLabel(course.mode)}</span>
            {course.duration_weeks && <span className="flex items-center gap-1"><Clock size={11} /> {course.duration_weeks}w</span>}
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
            <span className="font-black text-white text-base">{course.price === 0 ? "Free" : formatCurrency(course.price)}</span>
            <span className="text-[11px] text-brand-400 font-semibold group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">Enroll →</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
