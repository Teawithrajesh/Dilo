import type { MetadataRoute } from "next";
import { DESIGN_GROUPS, designImage } from "@/lib/designs";
import { INDEXABLE, PUBLIC_PAGES, SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

// Pictures shown on each page, so Google Images can find them (absolute addresses).
const IMAGES: Record<string, string[]> = {
  "/welcome/": ["/brand/dilo-logo.png", "/brand/dilo-mascot.png"],
  "/designs/": DESIGN_GROUPS.flatMap((g) => g.designs.map(designImage)),
  "/nimantran/": ["/nimantran/family.jpg", "/nimantran/flatlay.jpg"],
};

export default function sitemap(): MetadataRoute.Sitemap {
  if (!INDEXABLE) return [];
  return PUBLIC_PAGES.map((p) => ({
    url: SITE_URL + p,
    changeFrequency: "weekly",
    priority: p === "/welcome/" ? 1 : p === "/designs/" ? 0.8 : 0.7,
    ...(IMAGES[p] ? { images: IMAGES[p].map((i) => SITE_URL + i) } : {}),
  }));
}
