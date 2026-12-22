import type { Metadata } from "next";

// Search engines (Google). Only the live build for dilowish.com sets NEXT_PUBLIC_SITE_INDEX=1 (scripts/build-all.mjs);
// the phone/test build stays hidden. Even on the live site only the public pages below may appear in search:
// the app, admin, private invitations (/i/), DreamLive and every other page keep the root "noindex".
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://dilowish.com").replace(/\/$/, "");
export const INDEXABLE = process.env.NEXT_PUBLIC_SITE_INDEX === "1";

/** Public pages listed in sitemap.xml and allowed in search results (paths end with "/", trailingSlash build). */
export const PUBLIC_PAGES = ["/welcome/", "/invitations/", "/studio/", "/nimantran/", "/early-access/", "/privacy/"] as const;

const OG_IMAGE = { url: "/og/dilo-share.png", width: 1200, height: 630, alt: "DILO Wish — Together, We Make Dreams Come True." };

/** Metadata for a public page: title, description, canonical address, link preview, and "index" on the live site. */
export function publicPage(path: string, title: string, description: string, image: string | typeof OG_IMAGE = OG_IMAGE): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { type: "website", siteName: "DILO Wish", url: path, title, description, locale: "en_IN", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [typeof image === "string" ? image : image.url] },
  };
}
