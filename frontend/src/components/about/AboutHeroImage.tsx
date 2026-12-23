"use client";

import { usePageHeroImage } from "@/lib/pageHero";

const defaultAboutImage =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1400&q=85&auto=format&fit=crop";

export default function AboutHeroImage() {
  const customImage = usePageHeroImage("about");
  return (
    <img
      src={customImage || defaultAboutImage}
      alt="Learners working together around a table during a technology class"
      loading="lazy"
      className="mx-auto mt-8 aspect-[16/8] w-full max-w-2xl rounded-xl object-cover shadow-[0_16px_40px_rgba(15,23,42,0.12)]"
    />
  );
}
