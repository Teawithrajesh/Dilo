import { expect, test, type Page } from "@playwright/test";

// Site audit (10 Dec 2026): every page at common Android widths, every invitation design with long text,
// and every internal link. Runs once (phone project only); the widths are set inside each test.

const WIDTHS = [360, 375, 390, 412, 430];
const ROUTES = ["/", "/welcome/", "/invitations/", "/invitations/business/", "/invitations/business/edit/?id=missing", "/studio/", "/studio/view/?template=royal-heritage", "/home/", "/event/", "/profile/",
  "/settings/", "/notifications/", "/communities/", "/community/", "/daily/", "/daily/calendar/", "/daily/horoscope/", "/dreamlive/", "/dreamlive/edit/", "/dreamlive/wallpaper/", "/dreamlive/canvas/", "/dreamlive/achieved/", "/sparkles/",
  "/letter/", "/survey/", "/feedback/", "/early-access/", "/privacy/", "/login/", "/signin/", "/join/", "/onboarding/",
  "/celebrate/wedding/", "/celebrate/birthday/", "/i/?s=missing", "/thanks/", "/account/"];
const TEMPLATES = ["royal-heritage", "black-gold", "chandni-nikah", "phulkari-karaj", "ivory-vows", "confetti-party", "haveli-darwaza",
  "kamal-bloom", "sitaron-ki-raat", "prem-kahani", "velvet-gift", "sheesh-mahal", "shahi-farmaan", "mughal-bagh", "emerald-jewel", "champagne-toast",
  "forever-pass", "sagai-issue", "cloud-nine", "chudi-khanak", "nayi-chaabi", "shubh-aangan", "wedding-passport", "wedding-express", "wedding-chat", "engagement-chat", "baby-delivery"];

/** Elements wider than the screen (the page itself can't scroll sideways, so these get cut off). */
const overflow = (page: Page) => page.evaluate(() => {
  const w = document.documentElement.clientWidth;
  const out: string[] = [];
  if (document.documentElement.scrollWidth > w + 1) out.push(`page scrollWidth ${document.documentElement.scrollWidth} > ${w}`);
  return out;
});

test.describe("audit", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "widths are set inside the test"));

  for (const w of WIDTHS) {
    test(`no page scrolls sideways or throws at ${w}px`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width: w, height: 800 });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
      const bad: string[] = [];
      for (const r of ROUTES) {
        const res = await page.goto(r);
        expect(res?.status(), r).toBeLessThan(400);
        await page.waitForTimeout(300);
        for (const o of await overflow(page)) bad.push(`${r}: ${o}`);
      }
      expect(bad).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test("every design with very long names, Hindi text and a long address fits a 360px phone", async ({ page }) => {
    test.setTimeout(360_000);
    await page.setViewportSize({ width: 360, height: 780 });
    const bad: string[] = [];
    for (const id of TEMPLATES) {
      await page.goto("/studio/");
      await expect(page.getByTestId(/^use-/).first()).toBeVisible(); // the list must be ready before we look for the design
      for (const o of [/Wedding/, /Birthday/, /Engagement/, /Baby Shower/, /Griha Pravesh/]) {
        if (await page.getByTestId(`use-${id}`).count()) break;
        await page.getByRole("radio", { name: o }).click();
        if (await page.getByTestId("com-all").count()) await page.getByTestId("com-all").click();
      }
      await page.getByTestId(`use-${id}`).click();
      await expect(page.getByTestId("builder-form")).toBeVisible();
      const draftId = new URL(page.url()).searchParams.get("id")!;
      await page.evaluate((did) => {
        const list = JSON.parse(localStorage.getItem("dilo-invitations") || "[]");
        const d = list.find((x: { id: string }) => x.id === did);
        Object.assign(d, {
          nameA: "Venkata Lakshmi Narasimha", nameB: "Siddharthbhai Chandrashekhar", age: "100",
          hosts: "सुपुत्री श्रीमती सुनीता देवी एवं श्री राजेश कुमार मेहता, गाँव रामपुर, ज़िला सीकर",
          venueName: "Shri Radha Krishna Marriage Garden & Banquet Hall",
          venueAddress: "Plot No. 1234/56-B, Near Old Railway Over-Bridge, Behind Government Senior Secondary School, Jhunjhunu Road, Sikar, Rajasthan 332001",
          signOff: "— मेहता, शर्मा एवं समस्त परिवारजन",
        });
        d.events = d.events.map((e: { name: string; place: string }) => ({ ...e, name: "Baraat Swagat & Milni Ceremony", place: "Shri Radha Krishna Banquet Lawns" }));
        localStorage.setItem("dilo-invitations", JSON.stringify(list));
      }, draftId);
      await page.goto(`/studio/view/?id=${draftId}`);
      await page.waitForTimeout(600);
      for (const o of await overflow(page)) bad.push(`${id} cover: ${o}`);
      // Text on the cover must stay on screen.
      const coverOff = await page.evaluate(() => {
        const out: string[] = [];
        const w = document.documentElement.clientWidth;
        document.querySelectorAll(".inv-cover-in *").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width && el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && (r.left < -1 || r.right > w + 1)) out.push(`${el.className || el.tagName} ${Math.round(r.left)}..${Math.round(r.right)}`);
        });
        return out;
      });
      for (const o of coverOff) bad.push(`${id} cover text off screen: ${o}`);
      await page.screenshot({ path: `test-results/audit/${id}-cover.png` });
      await page.getByTestId("inv-skip").click();
      await page.waitForTimeout(500);
      for (const o of await overflow(page)) bad.push(`${id} page: ${o}`);
      const offs = await page.evaluate(() => {
        const out: string[] = [];
        const w = document.documentElement.clientWidth;
        document.querySelectorAll(".inv-page h1, .inv-page h2, .inv-page p, .inv-page span, .inv-page b").forEach((el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          if (!r.width || cs.visibility === "hidden") return;
          // Swipeable rows (story, functions, gallery) are meant to continue off screen.
          for (let a = el.parentElement; a; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX)) return;
          if (r.left < -1 || r.right > w + 1) out.push(`${el.tagName}.${String(el.className).slice(0, 30)} "${(el.textContent || "").slice(0, 30)}" ${Math.round(r.left)}..${Math.round(r.right)}`);
        });
        return out.slice(0, 5);
      });
      for (const o of offs) bad.push(`${id} text off screen: ${o}`);
      await page.screenshot({ path: `test-results/audit/${id}-page.png`, fullPage: true });
    }
    expect(bad).toEqual([]);
  });

  test("no internal link leads to a missing page", async ({ page, request }) => {
    test.setTimeout(180_000);
    const seen = new Set<string>();
    for (const r of ROUTES) {
      await page.goto(r);
      await page.waitForTimeout(250);
      for (const h of await page.$$eval("a[href]", (as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href")!))) {
        if (!h.startsWith("/") || h.startsWith("//")) continue;
        seen.add(h.split("#")[0].split("?")[0] || "/");
      }
    }
    const missing: string[] = [];
    for (const h of seen) {
      const res = await request.get(h);
      if (res.status() >= 400) missing.push(`${h} → ${res.status()}`);
    }
    expect(missing).toEqual([]);
  });
});
