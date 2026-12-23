import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";

export type PageHeroPage = "about" | "contact";

export const pageHeroEndpoint = (page: PageHeroPage) => `/admin/settings/page-hero/${page}`;
export const pageHeroQueryKey = (page: PageHeroPage) => ["page-hero-image", page] as const;

/** Admin-uploaded hero image URL for a public page, or null when the page should use its default. */
export function usePageHeroImage(page: PageHeroPage): string | null {
  const { data } = useQuery({
    queryKey: pageHeroQueryKey(page),
    queryFn: async () => (await api.get<{ url: string | null }>(pageHeroEndpoint(page))).data,
  });
  return data?.url || null;
}
