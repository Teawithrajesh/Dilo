import { expect, test } from "@playwright/test";
import { readFileSync, statSync } from "node:fs";

// Google: only the live build (site/) may be indexed, and only its public pages. Reads the built files.
const read = (p: string) => readFileSync(p, "utf8");
const robotsMeta = (html: string) => html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? "";
const PUBLIC = ["welcome", "invitations", "invitations/business", "designs", "nimantran", "early-access", "privacy"];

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
  // /studio/ is the same page as /invitations/: Google counts it once, under /invitations/.
  expect(robotsMeta(read("site/studio/index.html"))).toBe("index, follow");
  expect(read("site/studio/index.html")).toContain('<link rel="canonical" href="https://dilowish.com/invitations/"/>');
  // The splash points search engines at /welcome/.
  expect(read("site/index.html")).toContain('<link rel="canonical" href="https://dilowish.com/welcome/"/>');
  expect(read("site/welcome/index.html")).toContain('"@type":"Organization"');
  // Popular search words (docs/SEO_KEYWORDS.md) are in the titles and descriptions.
  expect(read("site/invitations/index.html")).toMatch(/<title>Wedding card &amp; invitation card online/);
  expect(read("site/studio/index.html")).toContain("invitation card maker");
  expect(read("site/invitations/index.html")).toMatch(/<meta name="keywords" content="[^"]*grah pravesh invitation card/);
});

test("Google Images: every design has a small picture, in the sitemap, with alt text on /designs/", () => {
  const ids = [...read("lib/invite/templates.ts").matchAll(/^ {4}id: "([a-z0-9-]+)"/gm)].map((m) => m[1]);
  expect(ids.length).toBeGreaterThan(20);
  const sitemap = read("site/sitemap.xml");
  const html = read("site/designs/index.html");
  for (const id of ids) {
    expect(statSync(`public/designs/${id}.jpg`).size, id).toBeLessThan(120_000);
    expect(sitemap, id).toContain(`<image:loc>https://dilowish.com/designs/${id}.jpg</image:loc>`);
    expect(html, id).toMatch(new RegExp(`<img src="/designs/${id}\\.jpg" alt="[^"]+ invitation card design by DILO Wish"`));
  }
  expect(sitemap).toContain("<image:loc>https://dilowish.com/nimantran/family.jpg</image:loc>");
  expect(read("site/nimantran/index.html")).toContain('alt="A family smiling together');
});

test("logo in Google: favicon sizes on the home page, favicon.ico, and a square logo in the structured data", () => {
  for (const page of ["site/index.html", "site/welcome/index.html"]) {
    const html = read(page);
    for (const size of ["48x48", "96x96", "192x192"]) expect(html, `${page} ${size}`).toContain(`sizes="${size}"`);
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1] ?? "[]");
    const org = json.find((x: { "@type": string }) => x["@type"] === "Organization");
    const site = json.find((x: { "@type": string }) => x["@type"] === "WebSite");
    expect(org.logo.url, page).toBe("https://dilowish.com/icons/icon-512.png");
    expect(site.name, page).toBe("DILO Wish");
    expect(site.url, page).toBe("https://dilowish.com/");
  }
  expect(statSync("site/favicon.ico").size).toBeGreaterThan(1000);
  expect(statSync("site/icons/favicon-96.png").size).toBeGreaterThan(500);
});

test("live site: private and app pages stay out of search", () => {
  for (const p of ["i", "home", "admin", "dreamlive", "studio/edit", "studio/view", "invitations/business/edit", "event", "profile", "settings", "signin", "login"]) {
    expect(robotsMeta(read(`site/${p}/index.html`)), p).toBe("noindex, nofollow");
  }
});

test("phone/test build stays hidden from search", () => {
  expect(read("preview/robots.txt")).toContain("Disallow: /");
  expect(read("preview/sitemap.xml")).not.toContain("<loc>");
  for (const p of PUBLIC) expect(robotsMeta(read(`preview/${p}/index.html`)), p).toBe("noindex, nofollow");
});
