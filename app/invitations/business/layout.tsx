import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
// Fonts the five business designs draw with (Inter, Plus Jakarta Sans and Cormorant come from the root layout;
// Cinzel 500/600 and Playfair 900 / 400 italic from the invitations layout).
import "@fontsource/cinzel/700.css";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";

export const metadata: Metadata = publicPage(
  "/invitations/business/",
  "Business invitation card maker · meetings, seminars, launches · DILO Wish",
  "Make premium business invitations online: business meetings, seminars, leadership meets, training programs, product launches and grand openings. Five editable designs, your photos, Hindi and English, download PNG, JPG or PDF and share on WhatsApp. बिज़नेस मीटिंग और सेमिनार के invitation card.",
  undefined,
  ["business invitation card", "meeting invitation card", "seminar invitation", "corporate invitation card", "product launch invitation", "grand opening invitation card", "business meeting invitation in hindi", "invitation card maker"],
);

export default function BusinessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
