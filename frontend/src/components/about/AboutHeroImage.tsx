"use client";

import { usePageHeroImage } from "@/lib/pageHero";

export default function AboutHeroImage() {
  const customImage = usePageHeroImage("about");
  return (
    <img
      src={customImage || "/about/hero.jpg"}
      alt="Learners working together around a table during a technology class"
      loading="lazy"
      className="absolute inset-y-0 right-0 h-full w-[58%] object-cover object-center"
    />
  );
}
