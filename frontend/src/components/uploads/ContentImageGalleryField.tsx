"use client";

import { ChangeEvent, useState } from "react";
import axios from "axios";
import { ImagePlus, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "@/lib/api";

interface Props {
  images: string[];
  onChange: (images: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

const MAX_IMAGES = 4;

export default function ContentImageGalleryField({ images, onChange, onUploadingChange }: Props) {
  const [uploading, setUploading] = useState(false);

  const uploadImages = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    const remaining = MAX_IMAGES - images.length;
    if (files.length > remaining) {
      toast.error(`You can add up to ${MAX_IMAGES} supporting images. Remove an image or select fewer files.`);
      event.target.value = "";
      return;
    }

    setUploading(true);
    onUploadingChange?.(true);
    let updatedImages = [...images];

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        try {
          const { data } = await api.post<{ url: string }>("/storage/content-image", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          updatedImages = [...updatedImages, data.url];
          onChange(updatedImages);
        } catch (error) {
          const detail = axios.isAxiosError(error) && typeof error.response?.data?.detail === "string"
            ? error.response.data.detail
            : `Unable to upload ${file.name}`;
          toast.error(detail);
        }
      }
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      event.target.value = "";
    }
  };

  return (
    <div>
      <div className="mb-2 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">Supporting images</p>
          <p className="mt-1 text-xs text-slate-500">Add up to four images for the article gallery.</p>
        </div>
        <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-brand-700">{images.length}/{MAX_IMAGES}</span>
      </div>

      {images.length > 0 && (
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {images.map((image, index) => (
            <div key={`${image}-${index}`} className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img src={image} alt={`Supporting image ${index + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label={`Remove image ${index + 1}`}
                title="Remove image"
                onClick={() => onChange(images.filter((_, imageIndex) => imageIndex !== index))}
                className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-slate-950/75 text-white opacity-100 backdrop-blur transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {images.length < MAX_IMAGES && (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-400 hover:bg-blue-50/60">
          <ImagePlus size={16} className="text-brand-600" />
          {uploading ? "Uploading images..." : "Add supporting images"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={uploading}
            onChange={uploadImages}
          />
        </label>
      )}
    </div>
  );
}
