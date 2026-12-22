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
import "./invite.css";

// /studio/ shows the same page as /invitations/ (the public front door), so Google is told to count it once,
// under /invitations/ (canonical). Two addresses with one page would split it in search.
export const metadata: Metadata = {
  ...publicPage(
    "/invitations/",
    "Free online invitation card maker · DILO Wish",
    "Make a beautiful, animated digital invitation card online for a wedding, engagement, birthday, baby shower or grah pravesh, then share its link with your guests on WhatsApp.",
    undefined,
    KW.studio,
  ),
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
