"use client";
import { useCourseFilters } from "@/hooks/useCourses";
import { courseModeLabel } from "@/types/course";

interface Props {
  filters: Record<string, string>;
  onChange: (filters: Record<string, string>) => void;
}

export default function CourseFilter({ filters, onChange }: Props) {
  const { data: options } = useCourseFilters();
  const set = (key: string, val: string) => {
    const next = { ...filters };
    next[key] === val ? delete next[key] : (next[key] = val);
    onChange(next);
  };

  const sections = [
    { title: "Category", key: "category", items: (options?.categories ?? []).map((value) => ({ value, label: value })) },
    { title: "Mode", key: "mode", items: (options?.modes ?? []).map((value) => ({ value, label: courseModeLabel(value) })) },
    { title: "Level", key: "level", items: (options?.levels ?? []).map((value) => ({ value, label: value })) },
  ];

  return (
    <div className="divide-y divide-slate-200">
      {sections.map(({ title, key, items }) => (
        <fieldset key={key} className="space-y-2 py-4 first:pt-0 last:pb-0">
          <legend className="mb-2 text-xs font-bold text-slate-900">{title}</legend>
          <div className="space-y-2">
            {items.map((item) => {
              const checked = filters[key] === item.value;
              return (
                <label key={item.value} className="flex cursor-pointer items-start gap-2 text-xs leading-4 text-slate-600 hover:text-slate-950">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => set(key, item.value)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      {Object.keys(filters).length > 0 && (
        <button
          type="button"
          onClick={() => onChange({})}
          className="mt-4 text-xs font-semibold text-blue-700 transition hover:text-blue-900 hover:underline"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}
