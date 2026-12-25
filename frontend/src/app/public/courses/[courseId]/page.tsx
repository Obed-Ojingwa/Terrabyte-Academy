"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { ArrowLeft, BookOpen, Check, ChevronDown, Clock3, Layers, User } from "lucide-react";
import PublicFooter from "@/components/ui/PublicFooter";
import PublicHeader from "@/components/ui/PublicHeader";
import { useCourse } from "@/hooks/useCourses";
import api from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import { courseModeLabel } from "@/types/course";

type CourseModuleLesson = {
  id: string;
  title: string;
  duration_min?: number;
};

type CourseModule = {
  id: string;
  title: string;
  lessons: CourseModuleLesson[];
};

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
  const { user } = useAuthStore();
  const { data: enrollments = [] } = useQuery({
    queryKey: ["my-enrollments"],
    queryFn: async () => (await api.get("/enrollments")).data,
    enabled: user?.role.name === "student",
  });
  const rawCourseId = Array.isArray(params?.courseId) ? params.courseId[0] : params?.courseId;
  const courseId = typeof rawCourseId === "string" ? rawCourseId : "";
  const { data: course, isLoading, isError } = useCourse(courseId);

  const enrollMutation = useMutation({
    mutationFn: async () => api.post("/enrollments", { course_id: courseId, mode: course?.mode || "online" }),
    onSuccess: () => {
      toast.success("Your application has been sent to the admin team for review.");
      router.push("/dashboard/student");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.detail || "Enrollment failed. Please try again.");
    },
  });

  const freeCourse = course?.price === 0;
  const hasThumbnail = Boolean(course?.thumbnail_url && course.thumbnail_url !== failedThumbnailUrl);
  const existingApplication = enrollments.find(
    (enrollment: { course_id?: string; course?: { id?: string }; status?: string }) =>
      (enrollment.course_id || enrollment.course?.id) === courseId && enrollment.status !== "rejected",
  );
  const alreadyApplied = Boolean(existingApplication);

  return (
    <div className="page-light min-h-screen pt-20 text-slate-950">
      <PublicHeader />
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <button type="button" onClick={() => router.push("/public/courses")} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-brand-600 transition-colors">
              <ArrowLeft size={16} /> Back to courses
            </button>
            <div>
              <h1 className="text-4xl font-black tracking-tight">Course details</h1>
              <p className="text-slate-600">Review the course details and apply. Applications are reviewed by an administrator.</p>
            </div>
          </div>
          <Link href="/public/courses" className="inline-flex self-center items-center justify-center rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-950 shadow-sm transition-all hover:bg-slate-50 sm:self-auto">
            Browse all courses
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
            <div className="rounded-3xl border border-slate-200 bg-slate-100 p-8 animate-pulse h-96" />
            <div className="rounded-3xl border border-slate-200 bg-slate-100 p-8 animate-pulse h-96" />
          </div>
        ) : isError || !course ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-10 text-center text-red-700">
            <p className="text-xl font-semibold">Unable to load course details.</p>
            <p className="mt-2 text-sm">Please return to the course list or try again later.</p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.5fr_0.7fr]">
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
              <div className="-mx-8 -mt-8 mb-8">
                <div className="relative aspect-[16/8] overflow-hidden bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 sm:aspect-[16/7]">
                  {hasThumbnail ? (
                    <img
                      src={course.thumbnail_url}
                      alt={`${course.title} course thumbnail`}
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={() => setFailedThumbnailUrl(course.thumbnail_url ?? null)}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_70%_20%,rgba(59,130,246,0.35),transparent_45%)]">
                      <BookOpen size={64} strokeWidth={1} className="text-white/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/10" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                    <div className="mb-3 flex flex-wrap gap-2">
                      <span className="rounded-full border border-white/20 bg-slate-950/35 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                        {course.category || "General"}
                      </span>
                      <span className="rounded-full border border-white/20 bg-slate-950/35 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                        {courseModeLabel(course.mode)}
                      </span>
                    </div>
                    <h2 className="max-w-3xl text-3xl font-black tracking-tight text-white drop-shadow sm:text-4xl">
                      {course.title}
                    </h2>
                  </div>
                </div>
              </div>

              <div className="mb-8">
                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                  <span>{course.category || "General"}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  <span>{course.level || "All levels"}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300" />
                  <span>{courseModeLabel(course.mode)}</span>
                </div>
                <p className="mt-4 max-w-2xl text-slate-600 leading-7">{course.description || "No description available for this course."}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Duration</div>
                  <div className="mt-2 text-lg font-semibold text-slate-950">{course.duration_weeks ? `${course.duration_weeks} weeks` : "Flexible"}</div>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">Start date</div>
                  <div className="mt-2 text-lg font-semibold text-slate-950">{course.start_date ? formatDate(course.start_date) : "To be announced"}</div>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                  <div className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">End date</div>
                  <div className="mt-2 text-lg font-semibold text-slate-950">{course.end_date ? formatDate(course.end_date) : "To be announced"}</div>
                </div>
              </div>

              <div className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <div className="mb-4 flex items-center gap-3 text-slate-700">
                  <User size={18} className="text-brand-500" />
                  <div>
                    <p className="text-sm font-semibold">Instructor</p>
                    <p className="text-sm text-slate-500">{course.tutor ? `${course.tutor.first_name} ${course.tutor.last_name}` : "Terrabyte Academy"}</p>
                  </div>
                </div>
                {course.tutor?.avatar_url ? (
                  <img src={course.tutor.avatar_url} alt={`${course.tutor.first_name} ${course.tutor.last_name}`} className="h-16 w-16 rounded-3xl object-cover" />
                ) : null}
              </div>

              <div className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-7">
                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Learning outcomes</p>
                  <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-950">What you&apos;ll learn</h3>
                </div>
                {course.learning_outcomes?.length ? (
                  <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    {course.learning_outcomes.map((outcome: string, index: number) => (
                      <li key={`${outcome}-${index}`} className="flex items-start gap-3 text-sm leading-6 text-slate-700">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                          <Check size={13} strokeWidth={3} aria-hidden="true" />
                        </span>
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-600">Gain practical skills in {course.category || "this course"} with structured learning and hands-on exercises.</p>
                )}
              </div>

              {!!course.topics?.length && (
                <div className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-6">
                  <div className="mb-4 text-lg font-semibold text-slate-950">Topics covered</div>
                  <ul className="grid gap-2 text-slate-600 sm:grid-cols-2">
                    {course.topics.map((topic: string) => <li key={topic} className="rounded-xl bg-white px-4 py-3">{topic}</li>)}
                  </ul>
                </div>
              )}

              {!!course.requirements?.length && (
                <div className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-6">
                  <div className="mb-4 text-lg font-semibold text-slate-950">Requirements</div>
                  <ul className="list-disc space-y-2 pl-5 text-slate-600">
                    {course.requirements.map((requirement: string) => <li key={requirement}>{requirement}</li>)}
                  </ul>
                </div>
              )}

              <div className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Explore the curriculum</p>
                  <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-950">Course outline</h3>
                </div>
                {course.course_outline?.length ? (
                  <div className="space-y-3">
                    {course.course_outline.map((module: { title: string; topics: string[] }, index: number) => (
                      <details key={`${module.title}-${index}`} open={index === 0} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 marker:hidden [&::-webkit-details-marker]:hidden sm:p-5">
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">{String(index + 1).padStart(2, "0")}</span>
                            <span className="font-semibold leading-6 text-slate-950">{module.title}</span>
                          </span>
                          <ChevronDown size={18} className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                        </summary>
                        <div className="border-t border-slate-100 px-4 pb-5 pt-4 sm:px-5">
                          <ul className="space-y-3">
                            {module.topics.map((topic, topicIndex) => (
                              <li key={`${topic}-${topicIndex}`} className="flex items-start gap-3 text-sm leading-6 text-slate-600">
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                                <span>{topic}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </details>
                    ))}
                  </div>
                ) : !course.modules?.length ? (
                  <p className="text-sm text-slate-500">Lesson structure is being prepared. Check back later for a full syllabus.</p>
                ) : (
                  <div className="space-y-3">
                    {(course.modules as CourseModule[] | undefined)?.map((module: CourseModule, index: number) => (
                      <details key={module.id} open={index === 0} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 marker:hidden [&::-webkit-details-marker]:hidden sm:p-5">
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">{String(index + 1).padStart(2, "0")}</span>
                            <span className="min-w-0">
                              <span className="block font-semibold leading-6 text-slate-950">{module.title}</span>
                              <span className="mt-0.5 block text-xs text-slate-500">{module.lessons.length} {module.lessons.length === 1 ? "lesson" : "lessons"}</span>
                            </span>
                          </span>
                          <ChevronDown size={18} className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                        </summary>
                        <div className="space-y-2 border-t border-slate-100 px-4 pb-5 pt-4 sm:px-5">
                          {module.lessons.map((lesson) => (
                            <div key={lesson.id} className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                              <div className="font-medium">{lesson.title}</div>
                              <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
                                <Clock3 size={14} />
                                <span>{lesson.duration_min ? `${lesson.duration_min} min` : "On demand"}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <aside className="mx-auto w-full max-w-md space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:mx-0">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <div className="flex justify-center">
                  <div className="rounded-full bg-brand-500 px-3 py-2 text-sm font-semibold text-white">{courseModeLabel(course.mode)}</div>
                </div>
                <div className="mt-6">
                  {!user || user.role.name !== "student" ? (
                    <Link
                      href="/auth/login"
                      className="mx-auto block w-full rounded-2xl bg-brand-500 py-4 text-center font-bold text-white transition-all hover:bg-brand-600"
                    >
                      Apply
                    </Link>
                  ) : alreadyApplied ? (
                    <Link
                      href="/dashboard/student"
                      className="mx-auto block w-full rounded-2xl border border-brand-200 bg-brand-50 py-4 text-center font-bold text-brand-700 transition-all hover:bg-brand-100"
                    >
                      {existingApplication?.status === "application_pending"
                        ? "Application awaiting approval"
                        : existingApplication?.status === "pending"
                          ? "Complete payment from your dashboard"
                          : "View this course on your dashboard"}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => enrollMutation.mutate()}
                      disabled={enrollMutation.isPending}
                      className="mx-auto block w-full rounded-2xl bg-brand-500 py-4 font-bold text-white transition-all hover:bg-brand-600 disabled:opacity-50"
                    >
                      {enrollMutation.isPending
                        ? "Applying..."
                        : "Apply to course"}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <div className="mb-4 flex items-center gap-2 text-slate-900 font-semibold">
                  <Layers size={18} className="text-brand-500" />
                  Course details
                </div>
                <div className="space-y-3 text-sm text-slate-600">
                  <p><strong className="text-slate-900">Category:</strong> {course.category || "None"}</p>
                  <p><strong className="text-slate-900">Level:</strong> {course.level || "Beginner"}</p>
                  <p><strong className="text-slate-900">Course mode:</strong> {courseModeLabel(course.mode)}</p>
                  <p><strong className="text-slate-900">Course fee:</strong> {freeCourse ? "Free" : formatCurrency(course.price)}</p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
      <PublicFooter />
    </div>
  );
}
