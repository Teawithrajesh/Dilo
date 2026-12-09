import type { Metadata } from "next";
import "@fontsource/noto-serif-devanagari/500.css";
import "@fontsource/noto-serif-devanagari/600.css";
import "@fontsource/noto-serif-gurmukhi/500.css";
import "@fontsource/noto-serif-gurmukhi/600.css";
import "./templates.css";

export const metadata: Metadata = {
  title: "Templates · DILO Wish",
  description: "Beautiful invitation cards for weddings and birthdays — Hindu, Muslim, Sikh and Christian designs in Hindi, English and Punjabi.",
};

export default function TemplatesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
