import type { Metadata } from "next";

// A person's own draft or preview: never in search results (the Studio home page is public, this page is not).
export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: null } };

export default function PrivateStudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
