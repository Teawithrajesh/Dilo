import type { Metadata } from "next";

// A person's own invitations dashboard: never in search results.
export const metadata: Metadata = { robots: { index: false, follow: false }, alternates: { canonical: null } };

export default function MyBizLayout({ children }: { children: React.ReactNode }) {
  return children;
}
