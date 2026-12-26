import type { Metadata } from "next";
import "@fontsource/kalam/devanagari-400.css";
import "@fontsource/kalam/latin-400.css";

// My Diary, Step 1: hidden handwriting test page. Not linked anywhere, not in the sitemap, "noindex" from the root layout.
// Kalam (OFL-1.1) is the fallback handwriting font: only its Regular Hindi + English files, only on this page.
export const metadata: Metadata = { title: "My handwriting (test) · DILO", robots: { index: false, follow: false } };

export default function HandTestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
