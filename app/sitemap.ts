import type { MetadataRoute } from "next";
import { siteConfig } from "@/site.config";
import { policyLinks } from "@/lib/business";

/** Emitted as a static /sitemap.xml. */
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteConfig.site.url}/`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    ...policyLinks.map((link) => ({
      url: `${siteConfig.site.url}${link.href}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
