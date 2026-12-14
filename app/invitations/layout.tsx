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

export const metadata: Metadata = {
  title: "Invitations · DILO Wish",
  description: "Premium interactive invitations for weddings and birthdays: open the envelope, pull the mauli, see every function, RSVP and directions.",
};

export default function InvitationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
