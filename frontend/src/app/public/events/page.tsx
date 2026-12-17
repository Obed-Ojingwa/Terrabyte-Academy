"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  Grid2X2,
  List,
  MapPin,
  Search,
  Tag,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import PublicHeader from "@/components/ui/PublicHeader";
import PublicFooter from "@/components/ui/PublicFooter";

type AcademyEvent = {
  id: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  type?: string | null;
  start_date: string;
  end_date?: string | null;
  location?: string | null;
  link?: string | null;
  is_online: boolean;
  created_at: string;
};

type EventView = "list" | "grid";

function getEventDateParts(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { day: "—", month: "TBD", monthKey: "", full: "Date to be confirmed" };
  }

  return {
    day: date.toLocaleDateString("en-NG", { day: "2-digit" }),
    month: date.toLocaleDateString("en-NG", { month: "short" }),
    monthKey: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
    full: date.toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  };
}

function EventImage({ event, className }: { event: AcademyEvent; className: string }) {
  if (!event.image_url) {
    return (
      <div
        className={`${className} grid place-items-center bg-gradient-to-br from-blue-100 via-slate-100 to-indigo-100`}
        aria-label="Terrabyte Academy event"
      >
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700/70">
          Terrabyte Academy
        </span>
      </div>
    );
  }

  return (
    <img
      src={event.image_url}
      alt={`${event.title} event`}
      className={`${className} object-cover`}
      loading="lazy"
    />
  );
}

function EventCard({ event, view }: { event: AcademyEvent; view: EventView }) {
  const date = getEventDateParts(event.start_date);
  const mapUrl = event.location
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`
    : null;

  return (
    <article
      className={
        view === "list"
          ? "grid overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md md:grid-cols-[minmax(190px,0.9fr)_minmax(0,1.5fr)_76px]"
          : "flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
      }
    >
      <div className={view === "list" ? "h-48 md:h-full md:min-h-[190px]" : "h-44"}>
        <EventImage event={event} className="h-full w-full" />
      </div>

      <div className={`flex min-w-0 flex-col p-4 sm:p-5 ${view === "grid" ? "flex-1" : ""}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-800">
            {event.type || "Academy event"}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            {event.is_online ? "Online" : "In person"}
          </span>
        </div>

        <h2 className="mt-2 text-base font-bold leading-snug text-slate-900 sm:text-lg">
          {event.title}
        </h2>

        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarDays size={14} className="shrink-0 text-blue-600" aria-hidden="true" />
          <span>{date.full}</span>
        </div>

        {event.location && (
          <div className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
            <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            {mapUrl && !event.is_online ? (
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-blue-700 hover:underline"
              >
                {event.location}
              </a>
            ) : (
              <span>{event.location}</span>
            )}
          </div>
        )}

        {event.description && (
          <p className="mt-3 line-clamp-3 text-xs leading-5 text-slate-600 sm:text-sm">
            {event.description}
          </p>
        )}

        {event.end_date && (
          <p className="mt-2 text-[11px] text-slate-500">
            Ends {getEventDateParts(event.end_date).full}
          </p>
        )}

        {event.link && (
          <a
            href={event.link}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-9 w-fit items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {event.is_online ? "Join event" : "Register"}
          </a>
        )}
      </div>

      <div
        className={`flex items-center justify-between border-t border-slate-100 px-4 py-3 md:flex-col md:justify-start md:border-l md:border-t-0 md:px-2 md:py-5 ${
          view === "grid" ? "md:border-l-0 md:border-t md:py-3" : ""
        }`}
      >
        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500 md:mt-1">
          {date.month}
        </span>
        <span className="text-xl font-bold leading-none text-slate-900 md:mt-1 md:text-2xl">
          {date.day}
        </span>
        <CalendarDays size={15} className="text-blue-600 md:mt-3" aria-hidden="true" />
      </div>
    </article>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
      <span className="sr-only">{label}</span>
      {label === "Month" ? (
        <CalendarDays size={16} className="shrink-0 text-blue-600" aria-hidden="true" />
      ) : label === "Location" ? (
        <MapPin size={16} className="shrink-0 text-blue-600" aria-hidden="true" />
      ) : (
        <Tag size={16} className="shrink-0 text-blue-600" aria-hidden="true" />
      )}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="min-w-0 flex-1 appearance-none bg-transparent text-xs outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function PublicEventsPage() {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [view, setView] = useState<EventView>("list");
  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<AcademyEvent[]>({
    queryKey: ["public-events"],
    queryFn: async () => (await api.get("/events")).data,
  });

  const eventTypes = useMemo(
    () => Array.from(new Set(events.map((event) => event.type?.trim()).filter((value): value is string => Boolean(value)))),
    [events],
  );
  const eventMonths = useMemo(() => {
    const months = new Map<string, string>();
    events.forEach((event) => {
      const { monthKey } = getEventDateParts(event.start_date);
      if (monthKey) {
        const [year, month] = monthKey.split("-");
        const label = new Date(Number(year), Number(month) - 1).toLocaleDateString("en-NG", {
          month: "long",
          year: "numeric",
        });
        months.set(monthKey, label);
      }
    });
    return Array.from(months, ([value, label]) => ({ value, label })).sort((a, b) =>
      a.value.localeCompare(b.value),
    );
  }, [events]);
  const eventLocations = useMemo(
    () =>
      Array.from(
        new Set(
          events
            .map((event) => event.location?.trim())
            .filter((value): value is string => Boolean(value)),
        ),
      ),
    [events],
  );

  const filteredEvents = events.filter((event) => {
    const searchText = search.trim().toLowerCase();
    const matchesSearch =
      !searchText ||
      [event.title, event.description, event.type, event.location]
        .some((value) => value?.toLowerCase().includes(searchText));
    const matchesType = selectedType === "all" || event.type?.trim() === selectedType;
    const matchesMonth =
      selectedMonth === "all" || getEventDateParts(event.start_date).monthKey === selectedMonth;
    const matchesLocation = selectedLocation === "all" || event.location?.trim() === selectedLocation;
    return matchesSearch && matchesType && matchesMonth && matchesLocation;
  });

  const hasActiveFilters =
    Boolean(search) ||
    selectedType !== "all" ||
    selectedMonth !== "all" ||
    selectedLocation !== "all";

  const clearFilters = () => {
    setSearch("");
    setSelectedType("all");
    setSelectedMonth("all");
    setSelectedLocation("all");
  };

  return (
    <div className="min-h-screen bg-[#f7f8fa] font-sans text-slate-950">
      <PublicHeader />

      <header className="relative overflow-hidden bg-gradient-to-r from-[#10192f] via-[#172b59] to-[#173c86] pt-16 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.12) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.12) 1px,transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-9 pt-7 sm:px-8 sm:pb-11">
          <a href="/" className="text-[11px] text-white/65 transition hover:text-white">
            ← Back to Academy Home
          </a>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
            Terrabyte Academy · Events
          </p>
          <h1 className="mt-2 max-w-3xl text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
            Looking for your next{" "}
            <span className="text-blue-200">learning event?</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/75">
            Discover upcoming workshops, webinars, and Academy events—online and in person.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-12 pt-6 sm:px-8 sm:pt-8">
        <section aria-label="Filter events" className="mb-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search events"
                aria-label="Search events"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:w-[570px] lg:flex-shrink-0">
              <FilterSelect
                label="Event type"
                value={selectedType}
                onChange={setSelectedType}
                options={[
                  { value: "all", label: "All event types" },
                  ...eventTypes.map((type) => ({ value: type, label: type })),
                ]}
              />
              <FilterSelect
                label="Month"
                value={selectedMonth}
                onChange={setSelectedMonth}
                options={[
                  { value: "all", label: "Any date" },
                  ...eventMonths,
                ]}
              />
              <FilterSelect
                label="Location"
                value={selectedLocation}
                onChange={setSelectedLocation}
                options={[
                  { value: "all", label: "All locations" },
                  ...eventLocations.map((location) => ({ value: location, label: location })),
                ]}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500" aria-live="polite">
              {filteredEvents.length} {filteredEvents.length === 1 ? "event" : "events"}
              {hasActiveFilters ? " found" : " available"}
            </p>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mr-2 text-xs font-medium text-blue-700 hover:text-blue-900 hover:underline"
                >
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                className={`grid h-9 w-9 place-items-center rounded-lg transition ${
                  view === "grid"
                    ? "bg-blue-600 text-white"
                    : "text-slate-500 hover:bg-white hover:text-blue-700"
                }`}
              >
                <Grid2X2 size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setView("list")}
                aria-label="List view"
                aria-pressed={view === "list"}
                className={`grid h-9 w-9 place-items-center rounded-lg transition ${
                  view === "list"
                    ? "bg-blue-600 text-white"
                    : "text-slate-500 hover:bg-white hover:text-blue-700"
                }`}
              >
                <List size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {isLoading ? (
          <div className="space-y-4" aria-label="Loading events">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : isError ? (
          <section className="rounded-2xl border border-red-100 bg-white px-6 py-14 text-center shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">We couldn&apos;t load events</h2>
            <p className="mt-2 text-sm text-slate-600">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isFetching ? "Trying again..." : "Try again"}
            </button>
          </section>
        ) : filteredEvents.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              {events.length ? "No events match these filters" : "No upcoming events yet"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {events.length
                ? "Try changing your search or filters to see more events."
                : "No upcoming events have been posted yet. Please check back soon."}
            </p>
            {events.length > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-sm font-semibold text-blue-700 hover:underline"
              >
                Clear filters
              </button>
            )}
          </section>
        ) : (
          <section
            aria-label="Upcoming events"
            className={view === "list" ? "space-y-4" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}
          >
            {filteredEvents.map((event) => (
              <EventCard key={event.id} event={event} view={view} />
            ))}
          </section>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
