import type { Metadata } from "next";
import "@fontsource/noto-serif-gurmukhi/500.css";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/great-vibes/400.css";
import "../studio/invite.css";

export const metadata: Metadata = {
  title: "Invitations · DILO Wish",
  description: "Premium interactive invitations for weddings and birthdays: open the envelope, pull the mauli, see every function, RSVP and directions.",
};

export default function InvitationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
