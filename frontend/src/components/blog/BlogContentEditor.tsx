"use client";

import { useRef, useState } from "react";
import { Bold, Heading2, Heading3, Highlighter } from "lucide-react";

type HighlightColor = "yellow" | "blue" | "green" | "rose" | "violet";

interface Props {
  value: string;
  onChange: (value: string) => void;
}

const highlightColors: { value: HighlightColor; label: string; className: string }[] = [
  { value: "yellow", label: "Yellow", className: "bg-yellow-200" },
  { value: "blue", label: "Blue", className: "bg-sky-200" },
  { value: "green", label: "Green", className: "bg-emerald-200" },
  { value: "rose", label: "Rose", className: "bg-rose-200" },
  { value: "violet", label: "Violet", className: "bg-violet-200" },
];

export default function BlogContentEditor({ value, onChange }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [highlightColor, setHighlightColor] = useState<HighlightColor>("yellow");

  const applyFormat = (format: "heading" | "subheading" | "bold" | "highlight") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end);
    let before = "";
    let after = "";
    let replacement = selected;

    if (format === "heading" || format === "subheading") {
      const marker = format === "heading" ? "## " : "### ";
      const text = selected || (format === "heading" ? "Article heading" : "Subheading");
      replacement = text.split("\n").map((line) => `${marker}${line}`).join("\n");
    } else {
      const text = selected || (format === "bold" ? "bold text" : "highlighted text");
      if (format === "bold") {
        before = "**";
        after = "**";
      } else {
        before = `{{highlight:${highlightColor}}}`;
        after = "{{/highlight}}";
      }
      replacement = `${before}${text}${after}`;
    }

    const next = `${value.slice(0, start)}${replacement}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      const cursor = start + replacement.length;
      textarea.focus();
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const toolbarButton = (label: string, icon: React.ReactNode, format: "heading" | "subheading" | "bold" | "highlight") => (
    <button
      key={label}
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => applyFormat(format)}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-blue-50 hover:text-brand-700"
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <div>
      <label htmlFor="blog-content" className="block text-sm font-semibold text-slate-800">Article content</label>
      <div className="mt-1.5 rounded-2xl border border-slate-200 bg-white shadow-sm focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-2.5">
          {toolbarButton("Heading", <Heading2 size={15} />, "heading")}
          {toolbarButton("Subheading", <Heading3 size={15} />, "subheading")}
          {toolbarButton("Bold", <Bold size={15} />, "bold")}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
            <Highlighter size={14} className="text-slate-500" />
            <select
              aria-label="Highlight color"
              value={highlightColor}
              onChange={(event) => setHighlightColor(event.target.value as HighlightColor)}
              className="max-w-24 bg-transparent text-xs font-medium text-slate-700 outline-none"
            >
              {highlightColors.map((color) => (
                <option key={color.value} value={color.value}>{color.label}</option>
              ))}
            </select>
            <span className={`h-3 w-3 rounded-full ${highlightColors.find((color) => color.value === highlightColor)?.className}`} />
          </div>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => applyFormat("highlight")}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-blue-50 hover:text-brand-700"
          >
            Highlight
          </button>
        </div>
        <textarea
          id="blog-content"
          ref={textareaRef}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={12}
          placeholder={"Write your article here. Use the toolbar to format headings, bold text, and colored highlights."}
          className="w-full resize-y rounded-b-2xl bg-transparent px-4 py-3 text-sm leading-7 text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        Select text and use the toolbar. Headings and highlights are rendered on the published article; HTML is not required.
      </p>
    </div>
  );
}
