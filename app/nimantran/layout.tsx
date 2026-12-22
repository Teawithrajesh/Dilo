import type { Metadata } from "next";
import { KW, publicPage } from "@/lib/seo";
import "@fontsource/noto-serif-gurmukhi/500.css";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/playfair-display/900.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/baloo-2/600.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/space-mono/400.css";
import "@fontsource/space-mono/700.css";
import "../studio/invite.css";
import "./nimantran.css";

const page = publicPage(
  "/nimantran/",
  "आप आमंत्रित हैं · DILO",
  "अपनों की ख़ुशी के लिए जादुई invitation card बनाइए: शादी, सगाई, जन्मदिन, गोद भराई, गृह प्रवेश। सब कुछ free।",
  "/nimantran/og.jpg",
  KW.nimantran,
);
export const metadata: Metadata = {
  ...page,
  openGraph: { ...page.openGraph, title: "आप आमंत्रित हैं 💌 DILO", description: "Invitation cards that open like magic. सब कुछ free.", locale: "hi_IN" },
};

export default function NimantranLayout({ children }: { children: React.ReactNode }) {
  return children;
}
