"use client";

import HomepageHeroManager from "@/components/site/HomepageHeroManager";
import { pageHeroEndpoint, pageHeroQueryKey } from "@/lib/pageHero";

/** Admin cards for the About and Contact page hero images. */
export default function PageHeroImagesManager() {
  return (
    <>
      <HomepageHeroManager
        endpoint={pageHeroEndpoint("about")}
        queryKey={pageHeroQueryKey("about")}
        title="About page image"
        description="Upload, replace, or remove the image under the About page heading."
        label="About page image"
        emptyText="Using the default About page image"
      />
      <HomepageHeroManager
        endpoint={pageHeroEndpoint("contact")}
        queryKey={pageHeroQueryKey("contact")}
        title="Contact page banner"
        description="Upload, replace, or remove the background image of the Contact page banner."
        label="Contact page banner"
        emptyText="Using the default blue gradient banner"
      />
    </>
  );
}
