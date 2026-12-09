import type { Metadata } from "next";
import "@fontsource/noto-serif-gurmukhi/500.css";
import "./invite.css";

export const metadata: Metadata = {
  title: "Invitation Studio · DILO Wish",
  description: "Create a beautiful, animated invitation for your wedding or birthday.",
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return children;
}
