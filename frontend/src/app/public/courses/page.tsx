"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Filter, Search } from "lucide-react";
import { useCourses, useCourseFilters } from "@/hooks/useCourses";
import CourseCard from "@/components/courses/CourseCard";
import CourseFilter from "@/components/courses/CourseFilter";
import PublicHeader from "@/components/ui/PublicHeader";
import { courseModeLabel } from "@/types/course";
import { CONTACT_EMAIL } from "@/lib/contact";
import academyLogo from "../terrabyte_academy_logo.png";

const pageSize = 6;

function categoryChipLabel(category: string) {
  return category === "Geographic Information Systems" ? "GIS & Mapping" : category;
}

export default function CoursesPage() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("popular");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const { data: filterOptions } = useCourseFilters();
  const { data, isLoading, isError } = useCourses({
    ...filters,
    ...(search.trim() ? { search: search.trim() } : {}),
    sort_by: sortBy,
    page: String(page),
    page_size: String(pageSize),
  });
  const categories = filterOptions?.categories ?? [];
  const activeFilterCount = Object.keys(filters).length;
  const currentPage = data?.page ?? page;
  const totalPages = data?.total_pages ?? 1;
  const firstCourse = data?.total ? (currentPage - 1) * pageSize + 1 : 0;
  const lastCourse = data?.total ? Math.min(currentPage * pageSize, data.total) : 0;
  const pageNumbers = totalPages <= 5
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : Array.from(new Set([1, Math.max(2, currentPage - 1), currentPage, Math.min(totalPages - 1, currentPage + 1), totalPages])).sort((a, b) => a - b);

  const updateFilters = (nextFilters: Record<string, string>) => {
    setFilters(nextFilters);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans text-slate-950">
      <PublicHeader />

      <header className="border-b border-slate-200 bg-gradient-to-br from-slate-50 via-white to-blue-50/50 px-5 pb-8 pt-24 sm:px-8 sm:pb-9 sm:pt-28">
        <div className="mx-auto max-w-[1320px]">
          <nav aria-label="Breadcrumb" className="mb-5 text-xs text-slate-500">
            <Link href="/" className="transition hover:text-blue-700">Home</Link>
            <span className="mx-2 text-slate-400">/</span>
            <span aria-current="page" className="font-medium text-slate-700">Courses</span>
          </nav>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
            Explore Courses
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Practical, career-ready tech training led by industry experts. Master the tools and
            skills in demand today.
          </p>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
        <div className="mx-auto max-w-[1320px]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <label className="relative block w-full lg:max-w-[520px]">
              <span className="sr-only">Search courses by title</span>
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search courses..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-xs text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="course-sort" className="sr-only">Sort courses</label>
              <div className="relative">
                <select
                  id="course-sort"
                  value={sortBy}
                  onChange={(event) => {
                    setSortBy(event.target.value);
                    setPage(1);
                  }}
                  className="min-w-[155px] appearance-none rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-9 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                >
                  <option value="popular">Sort by: Most Popular</option>
                  <option value="newest">Sort by: Newest</option>
                  <option value="title_asc">Sort by: A to Z</option>
                  <option value="title_desc">Sort by: Z to A</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((open) => !open)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="mobile-course-filters"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-blue-400 hover:text-blue-800 lg:hidden"
              >
                <Filter size={14} aria-hidden="true" />
                Filter Results{activeFilterCount ? ` (${activeFilterCount})` : ""}
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2" aria-label="Filter by category">
            <button
              type="button"
              onClick={() => {
                const next = { ...filters };
                delete next.category;
                updateFilters(next);
              }}
              aria-pressed={!filters.category}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                !filters.category
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-800"
              }`}
            >
              All Categories
            </button>
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => updateFilters({ ...filters, category })}
                aria-pressed={filters.category === category}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                  filters.category === category
                    ? "border-blue-700 bg-blue-700 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-800"
                }`}
              >
                {categoryChipLabel(category)}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-[1320px] items-start gap-5 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[190px_minmax(0,1fr)]">
        <aside
          id="mobile-course-filters"
          className={`${mobileFiltersOpen ? "block" : "hidden"} rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:block`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-slate-600">Filters</h2>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => updateFilters({})}
                className="text-[11px] font-medium text-blue-700 hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <CourseFilter filters={filters} onChange={updateFilters} />
        </aside>

        <section aria-label="Course results" className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              {data ? (
                <>Showing <span className="font-semibold text-slate-900">{firstCourse}–{lastCourse}</span> of <span className="font-semibold text-slate-900">{data.total}</span> courses</>
              ) : (
                "Browse available courses"
              )}
            </p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => updateFilters({})}
                className="text-xs font-medium text-blue-700 hover:underline lg:hidden"
              >
                Clear filters
              </button>
            )}
          </div>

          {isError ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-8 text-center text-sm text-rose-800">
              We couldn&apos;t load courses right now. Please try again.
            </div>
          ) : isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: pageSize }).map((_, index) => (
                <div key={index} className="h-[340px] animate-pulse rounded-xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : data?.items.length ? (
            <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.items.map((course) => (
                <CourseCard key={course.id} course={course} variant="catalog" />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
              <p className="text-sm font-semibold text-slate-800">No courses match your search</p>
              <p className="mt-1 text-xs text-slate-500">Try another search or clear some filters.</p>
              {(activeFilterCount > 0 || search) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    updateFilters({});
                  }}
                  className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  Clear search and filters
                </button>
              )}
            </div>
          )}

          {data && totalPages > 1 && (
            <nav aria-label="Course pages" className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">Page {currentPage} of {totalPages}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={currentPage <= 1}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                {pageNumbers.map((pageNumber, index) => (
                    <span key={pageNumber} className="contents">
                    {index > 0 && pageNumber - pageNumbers[index - 1] > 1 && (
                      <span aria-hidden="true" className="px-1 text-slate-400">…</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      aria-current={pageNumber === currentPage ? "page" : undefined}
                      className={`h-9 min-w-9 rounded-lg border px-2 text-xs font-semibold transition ${
                        pageNumber === currentPage
                          ? "border-blue-700 bg-blue-700 text-white"
                          : "border-slate-300 bg-white text-slate-800 hover:border-blue-500"
                      }`}
                    >
                      {pageNumber}
                    </button>
                    </span>
                  ))}
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  disabled={currentPage >= totalPages}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </section>
      </main>

      <footer className="bg-[#0d1729] px-5 py-8 text-white sm:px-8">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-8 border-b border-white/10 pb-7 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_0.7fr_1fr]">
            <div>
              <Link href="/" aria-label="Terrabyte Academy home" className="inline-flex rounded-md bg-white p-2">
                <Image src={academyLogo} alt="Terrabyte Academy" className="h-10 w-auto object-contain" />
              </Link>
              <p className="mt-3 max-w-xs text-xs leading-5 text-blue-100/65">
                Building Africa&apos;s next generation of tech professionals.
              </p>
            </div>
            <div>
              <h2 className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200">Company</h2>
              <div className="flex flex-col gap-2 text-xs text-blue-100/65">
                <Link href="/about" className="hover:text-white">About us</Link>
                <Link href="/contact" className="hover:text-white">Contact</Link>
              </div>
            </div>
            <div>
              <h2 className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200">Courses</h2>
              <div className="flex flex-col gap-2 text-xs text-blue-100/65">
                {categories.slice(0, 3).map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      updateFilters({ ...filters, category });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="text-left hover:text-white"
                  >
                    {categoryChipLabel(category)}
                  </button>
                ))}
                <Link href="/public/courses" className="hover:text-white">All courses</Link>
              </div>
            </div>
            <div>
              <h2 className="mb-3 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200">Resources</h2>
              <div className="flex flex-col gap-2 text-xs text-blue-100/65">
                <Link href="/public/blog" className="hover:text-white">Blog & news</Link>
                <Link href="/public/events" className="hover:text-white">Events</Link>
                <Link href="/public/verify-certificate" className="hover:text-white">Verify certificate</Link>
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-white">Contact support</a>
              </div>
            </div>
          </div>
          <p className="pt-4 text-[10px] text-blue-100/45">
            © {new Date().getFullYear()} Terrabyte Academy. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
