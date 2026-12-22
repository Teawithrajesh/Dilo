// Pictures of every invitation design for Google Images and the /designs/ gallery (founder, 22 Dec 2026:
// "Dilo ki images bhi search mein dalo"). Real screenshots of each design's sample cover; only the app's own
// buttons and the banner are hidden, the design itself is not changed.
// Run after `npm run preview:update`:  npm run serve  (other tab)  →  node scripts/design-images.mjs
// Writes public/designs/<template id>.jpg; then run `npm run preview:update` again so both builds copy them.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, statSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:8080";
// Template ids: lines `    id: "..."` (4 spaces) in TEMPLATES; palette ids sit deeper and are skipped.
const ids = [...readFileSync("lib/invite/templates.ts", "utf8").matchAll(/^ {4}id: "([a-z0-9-]+)"/gm)].map((m) => m[1]);
const only = process.argv.slice(2);
mkdirSync("public/designs", { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1.25 });
for (const id of only.length ? only : ids) {
  await page.goto(`${BASE}/studio/view/?template=${id}`);
  await page.waitForTimeout(2500); // let the cover's entrance animation finish
  await page.addStyleTag({ content: '[role="status"],[data-testid="view-back"],.inv-skip{display:none!important}' });
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("button,a")) if (/^\s*Skip\b/.test(el.textContent ?? "")) el.style.display = "none";
  });
  await page.waitForTimeout(300);
  const path = `public/designs/${id}.jpg`;
  await page.screenshot({ path, type: "jpeg", quality: 78 });
  console.log(`${path}  ${Math.round(statSync(path).size / 1024)} KB`);
}
await browser.close();
