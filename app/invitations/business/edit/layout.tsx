import type { Metadata } from "next";

// A person's own business invitation: never in search results.
export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: null } };

export default function PrivateBizLayout({ children }: { children: React.ReactNode }) {
  return children;
}
