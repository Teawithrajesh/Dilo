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
import "../studio/invite.css";

export const metadata: Metadata = publicPage(
  "/invitations/",
  "Wedding card & invitation card online · DILO Wish",
  "Free online invitation card maker: digital wedding, engagement, birthday, baby shower and grah pravesh invitation cards. Open the envelope, pull the mauli, see every function, RSVP and directions. शादी का कार्ड, सगाई और जन्मदिन के online invitation card.",
  undefined,
  [...KW.invites, ...KW.studio],
);

export default function InvitationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
