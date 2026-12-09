import type { Metadata } from "next";
import "@fontsource/noto-serif-devanagari/500.css";
import "@fontsource/noto-serif-devanagari/600.css";
import "@fontsource/noto-serif-gurmukhi/500.css";
import "@fontsource/noto-serif-gurmukhi/600.css";
import "../templates/templates.css";

export const metadata: Metadata = {
  title: "Invitation cards · DILO Wish",
  description: "Wedding and birthday invitations: ready-made card designs in Hindi, English and Punjabi, or a free digital invitation.",
};

export default function InvitationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
