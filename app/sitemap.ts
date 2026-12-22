import type { MetadataRoute } from "next";
import { INDEXABLE, PUBLIC_PAGES, SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!INDEXABLE) return [];
  return PUBLIC_PAGES.map((p) => ({ url: SITE_URL + p, changeFrequency: "weekly", priority: p === "/welcome/" ? 1 : 0.7 }));
}
