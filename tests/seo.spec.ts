import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

// Google: only the live build (site/) may be indexed, and only its public pages. Reads the built files.
const read = (p: string) => readFileSync(p, "utf8");
const robotsMeta = (html: string) => html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "";
const PUBLIC = ["welcome", "invitations", "studio", "nimantran", "early-access", "privacy"];

test("live site: robots.txt allows crawling and points to the sitemap", () => {
  const r = read("site/robots.txt");
  expect(r).toContain("Allow: /");
  expect(r).toContain("Sitemap: https://dilowish.com/sitemap.xml");
});

test("live site: sitemap lists exactly the public pages", () => {
  const locs = [...read("site/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toEqual(PUBLIC.map((p) => `https://dilowish.com/${p}/`));
});

test("live site: public pages are indexable with a canonical address and a description", () => {
  for (const p of PUBLIC) {
    const html = read(`site/${p}/index.html`);
    expect(robotsMeta(html), p).toBe("index, follow");
    expect(html, p).toContain(`<link rel="canonical" href="https://dilowish.com/${p}/"/>`);
    expect(html, p).toMatch(/<meta name="description" content="[^"]{40,}"/);
  }
  // The splash points search engines at /welcome/.
  expect(read("site/index.html")).toContain('<link rel="canonical" href="https://dilowish.com/welcome/"/>');
  expect(read("site/welcome/index.html")).toContain('"@type":"Organization"');
  // Popular search words (docs/SEO_KEYWORDS.md) are in the titles and descriptions.
  expect(read("site/invitations/index.html")).toMatch(/<title>Wedding card &amp; invitation card online/);
  expect(read("site/studio/index.html")).toContain("invitation card maker");
  expect(read("site/invitations/index.html")).toMatch(/<meta name="keywords" content="[^"]*grah pravesh invitation card/);
});

test("live site: private and app pages stay out of search", () => {
  for (const p of ["i", "home", "admin", "dreamlive", "studio/edit", "studio/view", "event", "profile", "settings", "signin", "login"]) {
    expect(robotsMeta(read(`site/${p}/index.html`)), p).toBe("noindex, nofollow");
  }
});

test("phone/test build stays hidden from search", () => {
  expect(read("preview/robots.txt")).toContain("Disallow: /");
  expect(read("preview/sitemap.xml")).not.toContain("<loc>");
  for (const p of PUBLIC) expect(robotsMeta(read(`preview/${p}/index.html`)), p).toBe("noindex, nofollow");
});
