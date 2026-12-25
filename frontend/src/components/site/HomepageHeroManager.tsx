"use client";

import { ChangeEvent, useEffect, useState } from "react";
import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImageIcon, Trash2, Upload } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "@/lib/api";

type HeroImageResponse = { url: string | null };

type HeroImageManagerProps = {
  /** Settings endpoint (GET/PUT/DELETE), relative to the API base URL. */
  endpoint?: string;
  queryKey?: readonly unknown[];
  title?: string;
  description?: string;
  /** Short name used in toasts, e.g. "Homepage background". */
  label?: string;
  emptyText?: string;
};

export default function HomepageHeroManager({
  endpoint = "/admin/settings/homepage-hero-image",
  queryKey = ["homepage-hero-image"],
  title = "Homepage background",
  description = "Upload, replace, or remove the image behind the homepage hero.",
  label = "Homepage background",
  emptyText = "Using the default homepage image",
}: HeroImageManagerProps = {}) {
  const queryClient = useQueryClient();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const heroQuery = useQuery({
    queryKey,
    queryFn: async () => (await api.get<HeroImageResponse>(endpoint)).data,
  });

  useEffect(() => {
    setPreviewUrl(heroQuery.data?.url ?? null);
  }, [heroQuery.data?.url]);

  const saveHeroMutation = useMutation({
    mutationFn: async (url: string) =>
      api.put(endpoint, {
        value: url,
        description: `${label} image`,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success(`${label} updated`);
    },
  });

  const deleteHeroMutation = useMutation({
    mutationFn: async () => api.delete(endpoint),
    onSuccess: () => {
      setPreviewUrl(null);
      queryClient.invalidateQueries({ queryKey });
      toast.success(`${label} removed`);
    },
  });

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const { data } = await api.post<{ url: string }>("/storage/homepage-hero", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setPreviewUrl(data.url);
      await saveHeroMutation.mutateAsync(data.url);
    } catch (error) {
      const detail = axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
        ? error.response.data.detail
        : `Unable to upload ${label.toLowerCase()} image`;
      toast.error(detail);
    } finally {
      event.target.value = "";
    }
  };

  const busy = saveHeroMutation.isPending || deleteHeroMutation.isPending;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
          <ImageIcon size={18} />
        </div>
        <div>
          <h2 className="font-semibold text-slate-950">{title}</h2>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
        {previewUrl ? (
          <img src={previewUrl} alt={`${label} preview`} className="h-48 w-full object-cover" />
        ) : (
          <div className="grid h-48 place-items-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
            <p className="text-sm text-white/60">{emptyText}</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
          <Upload size={16} />
          {previewUrl ? "Replace image" : "Upload image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={handleUpload}
            disabled={busy}
          />
        </label>
        {previewUrl && (
          <button
            type="button"
            onClick={() => deleteHeroMutation.mutate()}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            <Trash2 size={16} />
            Remove image
          </button>
        )}
      </div>
    </section>
  );
}
