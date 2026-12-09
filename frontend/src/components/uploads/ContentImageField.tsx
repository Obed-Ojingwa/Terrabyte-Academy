"use client";

import { ChangeEvent, useState } from "react";
import axios from "axios";
import { ImagePlus, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "@/lib/api";

interface Props {
  label: string;
  value: string;
  onChange: (url: string) => void;
}

export default function ContentImageField({ label, value, onChange }: Props) {
  const [uploading, setUploading] = useState(false);

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    setUploading(true);

    try {
      const { data } = await api.post<{ url: string }>("/storage/content-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      onChange(data.url);
      toast.success(`${label} uploaded. Save the post to publish it.`);
    } catch (error) {
      const detail = axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
        ? error.response.data.detail
        : `Unable to upload ${label.toLowerCase()}`;
      toast.error(detail);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-800">{label}</label>
      {value ? (
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
          <img src={value} alt={`${label} preview`} className="h-48 w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-rose-600"
          >
            <X size={14} /> Remove
          </button>
        </div>
      ) : (
        <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-brand-400 hover:bg-blue-50/60">
          <ImagePlus size={22} className="mb-2 text-brand-600" />
          <span className="text-sm font-semibold text-slate-800">{uploading ? "Uploading image..." : "Choose a cover image"}</span>
          <span className="mt-1 text-xs text-slate-500">JPEG, PNG, or WebP · up to 5 MB</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={upload}
          />
        </label>
      )}
      {value && (
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700">
          <ImagePlus size={15} /> {uploading ? "Uploading..." : "Replace image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={upload}
          />
        </label>
      )}
    </div>
  );
}
