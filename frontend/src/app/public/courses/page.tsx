"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { useCourses, usePopularCourses } from "@/hooks/useCourses";
import CourseCard from "@/components/courses/CourseCard";
import CourseFilter from "@/components/courses/CourseFilter";
import PublicHeader from "@/components/ui/PublicHeader";

export default function CoursesPage() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const { data, isLoading } = useCourses({ ...filters, ...(search ? { search } : {}) });
  const { data: suggestions } = usePopularCourses(6);

  return (
    <div className="page-light min-h-screen pt-20 font-sans text-slate-950">
      <PublicHeader />
      <header className="mx-auto max-w-7xl px-6 pb-7 pt-12 sm:px-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-brand-600">
          Learn with Terrabyte Academy
        </p>
        <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
          Explore Courses
        </h1>
        <p className="mt-2 text-base leading-7 text-slate-600">
          Find the perfect course to advance your career.
        </p>
        <div className="relative mt-7">
          <label htmlFor="course-search" className="sr-only">
            Search courses
          </label>
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            id="course-search"
            type="search"
            placeholder="Search courses..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
          />
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 px-6 pb-16 sm:px-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <aside className="page-surface rounded-2xl p-5 lg:sticky lg:top-24">
          <h2 className="mb-5 text-sm font-bold text-slate-950">Filter courses</h2>
          <CourseFilter filters={filters} onChange={setFilters} />
        </aside>

        <div className="min-w-0">
          {suggestions?.length ? (
            <section className="mb-10">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-950">
                    Popular courses
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Popular with our learning community
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {suggestions.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="all-courses-heading">
            <div className="mb-4 border-b border-slate-200 pb-3">
              <h2
                id="all-courses-heading"
                className="text-xl font-bold tracking-tight text-slate-950"
              >
                All courses
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Browse programs and filter by category, learning mode, or level.
              </p>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {[...Array(6)].map((_, index) => (
                  <div
                    key={index}
                    className="h-64 animate-pulse rounded-2xl bg-[#071428]"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {data?.items?.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
                {!data?.items?.length && (
                  <p className="col-span-full rounded-2xl border border-dashed border-slate-300 py-16 text-center text-sm text-slate-500">
                    No courses found matching your filters.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
