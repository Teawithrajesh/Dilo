import type { MetadataRoute } from "next";
import { INDEXABLE, SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

// Live site: crawlers may read every page (private pages say "noindex" themselves, which a crawler must be able to read).
// Phone/test build: stay out of search entirely.
export default function robots(): MetadataRoute.Robots {
  if (!INDEXABLE) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: SITE_URL + "/sitemap.xml" };
}
