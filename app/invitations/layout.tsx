import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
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

export const metadata: Metadata = publicPage(
  "/invitations/",
  "Digital invitation cards for weddings & birthdays · DILO Wish",
  "Premium interactive invitations for weddings and birthdays: open the envelope, pull the mauli, see every function, RSVP and directions. शादी, सगाई और जन्मदिन के online invitation card.",
);

export default function InvitationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
