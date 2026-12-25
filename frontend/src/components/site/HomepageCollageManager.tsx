"use client";

import { ChangeEvent, useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, RotateCcw, Trash2, Upload } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "@/lib/api";
import {
  DEFAULT_COLLAGE_IMAGES,
  HOMEPAGE_COLLAGE_QUERY_KEY,
  HomepageCollageSettings,
  fetchHomepageCollage,
} from "@/lib/homepageCollage";

const SLOT_LABELS = ["Large top image", "Bottom-left image", "Bottom-right image"];

export default function HomepageCollageManager() {
  const queryClient = useQueryClient();
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  const collageQuery = useQuery({
    queryKey: HOMEPAGE_COLLAGE_QUERY_KEY,
    queryFn: fetchHomepageCollage,
  });

  const current: HomepageCollageSettings = collageQuery.data ?? { images: [null, null, null], show_logo: true };

  const saveMutation = useMutation({
    mutationFn: async (next: HomepageCollageSettings) =>
      (await api.put<HomepageCollageSettings>("/admin/settings/homepage-collage", next)).data,
    onSuccess: (data) => {
      queryClient.setQueryData(HOMEPAGE_COLLAGE_QUERY_KEY, data);
      toast.success("Homepage collage updated");
    },
    onError: () => toast.error("Unable to update homepage collage"),
  });

  const resetMutation = useMutation({
    mutationFn: async () =>
      (await api.delete<HomepageCollageSettings>("/admin/settings/homepage-collage")).data,
    onSuccess: (data) => {
      queryClient.setQueryData(HOMEPAGE_COLLAGE_QUERY_KEY, data);
      toast.success("Homepage collage reset to defaults");
    },
    onError: () => toast.error("Unable to reset homepage collage"),
  });

  const withImage = (slot: number, url: string | null): HomepageCollageSettings => ({
    ...current,
    images: current.images.map((image, index) => (index === slot ? url : image)),
  });

  const handleUpload = async (slot: number, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    setUploadingSlot(slot);

    try {
      const { data } = await api.post<{ url: string }>("/storage/homepage-hero", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await saveMutation.mutateAsync(withImage(slot, data.url));
    } catch (error) {
      const detail = axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
        ? error.response.data.detail
        : "Unable to upload collage image";
      toast.error(detail);
    } finally {
      setUploadingSlot(null);
      event.target.value = "";
    }
  };

  const busy = collageQuery.isLoading || saveMutation.isPending || resetMutation.isPending || uploadingSlot !== null;
  const hasCustomImages = current.images.some(Boolean);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <LayoutGrid size={18} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-950">&ldquo;Why Terrabyte Academy&rdquo; images</h2>
            <p className="text-sm text-slate-500">Replace the three collage images on the homepage and choose whether the logo badge appears between them.</p>
          </div>
        </div>
        {(hasCustomImages || !current.show_logo) && (
          <button
            type="button"
            onClick={() => resetMutation.mutate()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCcw size={15} />
            Reset to defaults
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {SLOT_LABELS.map((label, slot) => {
          const customUrl = current.images[slot];
          const previewUrl = customUrl || DEFAULT_COLLAGE_IMAGES[slot];
          return (
            <div key={label} className="rounded-2xl border border-slate-200 p-3">
              <div className="relative h-32 overflow-hidden rounded-xl bg-slate-100">
                <img src={previewUrl} alt={`${label} preview`} className="h-full w-full object-cover" />
                {!customUrl && (
                  <span className="absolute left-2 top-2 rounded-full bg-slate-900/70 px-2 py-0.5 text-[11px] font-semibold text-white">Default</span>
                )}
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">{label}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600 ${busy ? "pointer-events-none opacity-50" : ""}`}>
                  <Upload size={14} />
                  {uploadingSlot === slot ? "Uploading…" : customUrl ? "Replace" : "Upload"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => handleUpload(slot, event)}
                    disabled={busy}
                  />
                </label>
                {customUrl && (
                  <button
                    type="button"
                    onClick={() => saveMutation.mutate(withImage(slot, null))}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    Use default
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 px-4 py-3">
        <span>
          <span className="block text-sm font-semibold text-slate-900">Show logo between images</span>
          <span className="block text-xs text-slate-500">Displays the round Terrabyte Academy badge where the collage images meet.</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={current.show_logo}
          disabled={busy}
          onChange={(event) => saveMutation.mutate({ ...current, show_logo: event.target.checked })}
          className="h-5 w-5 cursor-pointer accent-brand-500"
        />
      </label>
    </section>
  );
}
