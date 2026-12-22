import { SITE_URL } from "@/lib/seo";

// Structured data for Google: who DILO Wish is and its address. Facts only (no ratings, prices or reviews).
export function SiteJsonLd() {
  const data = [
    { "@context": "https://schema.org", "@type": "Organization", name: "DILO Wish", alternateName: "DILO", url: SITE_URL + "/", logo: SITE_URL + "/brand/dilo-logo.png", slogan: "Together, We Make Dreams Come True." },
    { "@context": "https://schema.org", "@type": "WebSite", name: "DILO Wish", alternateName: "DILO", url: SITE_URL + "/", inLanguage: ["en-IN", "hi-IN"] },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
