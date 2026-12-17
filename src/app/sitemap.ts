import type { MetadataRoute } from "next";
import { getSiteContent } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { programs } = await getSiteContent();
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    ...programs.map((p) => ({
      url: absoluteUrl(`/voyages/${p.slug}`),
      ...(p.updated_at ? { lastModified: new Date(p.updated_at) } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: absoluteUrl("/confidentialite"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
