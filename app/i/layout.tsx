import type { Metadata } from "next";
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

// The public invitation link. One static page reads the invitation by its permanent name (?s=…).
// The link preview (WhatsApp/Facebook) is the same for every invitation, because the site is static;
// a per-invitation preview needs a server step (planned with real accounts).
export const metadata: Metadata = {
  title: "You're invited · DILO Wish",
  description: "Open your invitation: every function, the venue, directions and RSVP.",
  openGraph: { title: "You're invited 💌", description: "Tap to open the invitation.", images: ["/brand/dilo-logo.png"] },
};

export default function PublicInviteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
