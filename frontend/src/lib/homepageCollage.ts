import api from "@/lib/api";

export type HomepageCollageSettings = {
  /** Three slots: [large top image, bottom-left, bottom-right]. `null` = use the default image. */
  images: (string | null)[];
  show_logo: boolean;
};

export const HOMEPAGE_COLLAGE_QUERY_KEY = ["homepage-collage"] as const;

export const DEFAULT_COLLAGE_IMAGES = [
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=900&q=85&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=700&q=85&auto=format&fit=crop",
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=700&q=85&auto=format&fit=crop",
];

export async function fetchHomepageCollage(): Promise<HomepageCollageSettings> {
  return (await api.get<HomepageCollageSettings>("/admin/settings/homepage-collage")).data;
}

/** Merge admin-configured images with defaults so every slot always has an image. */
export function resolveCollageImages(settings?: HomepageCollageSettings | null): string[] {
  return DEFAULT_COLLAGE_IMAGES.map((fallback, index) => settings?.images?.[index] || fallback);
}
