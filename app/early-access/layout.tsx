import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";

export const metadata: Metadata = publicPage(
  "/early-access/",
  "Get early access · DILO Wish",
  "DILO Wish isn't open yet. Leave your email and you'll be among the first families invited to create a real account.",
);

export default function EarlyAccessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
