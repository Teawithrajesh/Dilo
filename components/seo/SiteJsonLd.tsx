import { SITE_URL } from "@/lib/seo";

// Structured data for Google: who DILO Wish is, its name and logo. Facts only (no ratings, prices or reviews).
// On the home page (/ and /welcome/). The logo is the square app icon: Google wants one that looks right on white,
// and the wide logo has white letters.
export function SiteJsonLd() {
  const data = [
    { "@context": "https://schema.org", "@type": "Organization", name: "DILO Wish", alternateName: ["DILO", "dilowish.com"], url: SITE_URL + "/", logo: { "@type": "ImageObject", url: SITE_URL + "/icons/icon-512.png", width: 512, height: 512 }, slogan: "Together, We Make Dreams Come True." },
    { "@context": "https://schema.org", "@type": "WebSite", name: "DILO Wish", alternateName: ["DILO", "dilowish.com"], url: SITE_URL + "/", inLanguage: ["en-IN", "hi-IN"] },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
