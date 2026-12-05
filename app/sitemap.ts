import type { MetadataRoute } from "next";
import { siteConfig } from "@/site.config";

/** Emitted as a static /sitemap.xml. The club's member pages stay out of it on purpose. */
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteConfig.site.url}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${siteConfig.site.url}/join/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
