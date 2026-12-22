import type { Metadata } from "next";

// Search engines (Google). Only the live build for dilowish.com sets NEXT_PUBLIC_SITE_INDEX=1 (scripts/build-all.mjs);
// the phone/test build stays hidden. Even on the live site only the public pages below may appear in search:
// the app, admin, private invitations (/i/), DreamLive and every other page keep the root "noindex".
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://dilowish.com").replace(/\/$/, "");
export const INDEXABLE = process.env.NEXT_PUBLIC_SITE_INDEX === "1";

/** Public pages listed in sitemap.xml and allowed in search results (paths end with "/", trailingSlash build). */
export const PUBLIC_PAGES = ["/welcome/", "/invitations/", "/invitations/business/", "/designs/", "/nimantran/", "/early-access/", "/privacy/"] as const;

// Search words people in India use most (Google Trends, India, Dec 2025 – Dec 2026; see docs/SEO_KEYWORDS.md).
// Only words for things DILO really does: no "video", "AI" or "printed card".
export const KW = {
  home: ["DILO Wish", "wishlist app", "family wishlist", "gift wishlist India", "digital invitation card", "online invitation card maker", "शादी का कार्ड"],
  invites: ["wedding card", "wedding invitation card", "invitation card", "online wedding invitation", "digital wedding invitation", "wedding invitation website", "engagement invitation card", "birthday invitation card", "1st birthday invitation", "grah pravesh invitation card", "baby shower invitation", "shadi invitation card", "invitation card in hindi", "शादी का कार्ड"],
  studio: ["invitation card maker", "free invitation card maker", "online invitation card maker", "wedding invitation maker", "digital invitation maker", "invitation card design", "wedding invitation templates", "birthday invitation card online free"],
  designs: ["invitation card design", "wedding invitation card design", "wedding card design", "birthday invitation card design", "engagement invitation card", "grah pravesh invitation card", "baby shower invitation card", "indian wedding invitation", "digital invitation card", "शादी का कार्ड डिज़ाइन"],
  nimantran: ["निमंत्रण पत्र", "शादी का कार्ड", "जन्मदिन निमंत्रण", "गृह प्रवेश निमंत्रण", "गोद भराई", "shadi invitation card", "invitation card in hindi"],
};

const OG_IMAGE = { url: "/og/dilo-share.png", width: 1200, height: 630, alt: "DILO Wish — Together, We Make Dreams Come True." };

/** Metadata for a public page: title, description, canonical address, link preview, and "index" on the live site. */
export function publicPage(path: string, title: string, description: string, image: string | typeof OG_IMAGE = OG_IMAGE, keywords: string[] = []): Metadata {
  return {
    title,
    description,
    ...(keywords.length ? { keywords } : {}),
    alternates: { canonical: path },
    robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { type: "website", siteName: "DILO Wish", url: path, title, description, locale: "en_IN", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [typeof image === "string" ? image : image.url] },
  };
}
