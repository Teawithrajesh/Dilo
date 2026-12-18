import type { Metadata } from "next";
import "@fontsource/cinzel/600.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/playfair-display/900.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/space-mono/700.css";

// Fonts the wallpaper designs draw with (lib/dreamlive/render.ts). Cormorant and Plus Jakarta come from the root layout.
export const metadata: Metadata = { title: "DreamLive · DILO", description: "Your private dream board and dream wallpapers." };

export default function DreamLiveLayout({ children }: { children: React.ReactNode }) {
  return children;
}
