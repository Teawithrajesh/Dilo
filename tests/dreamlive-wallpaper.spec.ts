import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { autoWall, DESIGNS } from "../lib/dreamlive/render";

// DILO DreamLive step 2 (18 Dec 2026): dream wallpapers — 10 designs, Auto layout, lock/home preview,
// privacy (amount, "why" and personal photo never drawn) and a PNG made for the phone's screen.

const NOW = new Date("2026-12-18T10:00:00+05:30");
const WHY = "Because my family deserves a calm place";

async function seed(page: Page, patch: Record<string, unknown> = {}) {
  await page.goto("/dreamlive/");
  await page.evaluate(([why, patch]) => {
    const now = new Date().toISOString();
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify({ v: 1, dreams: [{
      id: "dr_a", category: "home", customCategory: "", title: "Our sea-facing home in Goa", why, targetDate: "2028-12-31", targetTime: "10:00",
      timezone: "Asia/Kolkata", amount: "5000000", affirmation: "Every day I take one more step toward my home.", photo: "", personalPhoto: "",
      milestones: [], actions: [{ id: "s1", title: "Save 20000 this month", done: false }], progress: 35, status: "active", onWallpaper: true,
      achievedOn: "", sort: 0, version: 1, createdAt: now, updatedAt: now, ...patch,
    }] }));
  }, [WHY, patch] as const);
}

/** Every word the page draws on a canvas, so the test can check what a wallpaper says. */
const recordText = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { __drawn: string[] };
  w.__drawn = [];
  const orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t: string, ...rest: [number, number]) { w.__drawn.push(String(t)); return orig.call(this, t, ...rest); };
});
const drawn = (page: Page) => page.evaluate(() => (window as unknown as { __drawn: string[] }).__drawn.join(" "));
const clearDrawn = (page: Page) => page.evaluate(() => { (window as unknown as { __drawn: string[] }).__drawn = []; });

test.use({ timezoneId: "Asia/Kolkata" });
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("Auto layout picks a design that suits the dream", () => {
  expect(DESIGNS).toHaveLength(10);
  expect(new Set(DESIGNS.map((d) => d.id)).size).toBe(10);
  const w = autoWall({ category: "travel", affirmation: "", targetDate: "2027-05-01", targetTime: "" });
  expect(w).toMatchObject({ spec: 1, design: "cinematic", fields: { title: true, date: true, countdown: true, affirmation: false, time: false } });
  expect(autoWall({ category: "home", affirmation: "x", targetDate: "", targetTime: "" }).fields).toMatchObject({ date: false, countdown: false, affirmation: true });
});

test("from the dashboard: all 10 designs draw, lock and home preview, days to go at draw time", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await recordText(page);
  await seed(page);
  await page.goto("/dreamlive/");
  await page.getByTestId("dl-wallpaper").click();
  await expect(page).toHaveURL(/\/dreamlive\/wallpaper\/\?id=dr_a/);
  await expect(page.getByRole("status").first()).toContainText("DEMO DATA");
  const canvas = page.getByTestId("dl-wall-canvas");
  await expect(canvas).toHaveAttribute("data-design", "royal-gold"); // Auto for a dream home
  await expect(page.getByTestId("dl-design-royal-gold")).toHaveAttribute("aria-pressed", "true");

  for (const d of DESIGNS) {
    await page.getByTestId(`dl-design-${d.id}`).click();
    await expect(canvas).toHaveAttribute("data-design", d.id);
    // Not blank: the picture has many different colours.
    const colours = await canvas.evaluate((c: HTMLCanvasElement) => {
      const px = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      const s = new Set<number>();
      for (let i = 0; i < px.length; i += 4 * 97) s.add((px[i] >> 4) * 256 + (px[i + 1] >> 4) * 16 + (px[i + 2] >> 4));
      return s.size;
    });
    expect(colours, d.id).toBeGreaterThan(20);
  }
  expect(await drawn(page)).toContain("744 DAYS TO GO");

  await page.getByTestId("dl-target-home").click();
  await expect(canvas).toHaveAttribute("data-target", "home");
  await page.getByTestId("dl-auto").click();
  await expect(canvas).toHaveAttribute("data-design", "royal-gold");
  expect(errors).toEqual([]);
});

test("privacy: amount and 'why' are never drawn; home screen is minimal; privacy mode draws no words", async ({ page }) => {
  await recordText(page);
  await seed(page);
  await page.goto("/dreamlive/wallpaper/?id=dr_a");
  await expect(page.getByTestId("dl-wall-canvas")).toBeVisible();
  for (const k of ["time", "progress", "next"] as const) await page.getByTestId(`dl-show-${k}`).check();
  await page.getByTestId("dl-design-midnight").click();
  let text = await drawn(page);
  expect(text).toContain("Our sea-facing home in Goa");
  expect(text).toContain("Next step: Save 20000 this month");
  expect(text).toContain("35%");
  for (const secret of ["5000000", "50,00,000", "50 lakh", WHY]) expect(text).not.toContain(secret);
  await expect(page.getByTestId("dl-private-note")).toContainText("estimated amount");

  await clearDrawn(page);
  await page.getByTestId("dl-target-home").click();
  await expect(page.getByTestId("dl-wall-canvas")).toHaveAttribute("data-target", "home");
  text = await drawn(page);
  expect(text).toContain("Our sea-facing home in Goa");
  expect(text).not.toContain("Every day I take");
  expect(text).not.toContain("Next step");

  await page.getByTestId("dl-target-lock").click();
  await page.getByTestId("dl-privacy").check();
  await page.getByTestId("dl-design-royal-gold").click();
  await clearDrawn(page);
  await page.getByTestId("dl-design-minimal").click();
  text = await drawn(page);
  for (const word of ["DREAM HOME", "sea-facing", "DAYS", "December", "Every day"]) expect(text).not.toContain(word);
});

test("saves a PNG made for this screen and remembers the style", async ({ page }) => {
  await seed(page);
  await page.goto("/dreamlive/wallpaper/?id=dr_a");
  await page.getByTestId("dl-design-magazine").click();
  const size = (await page.getByTestId("dl-wall-size").textContent())!.match(/(\d+) × (\d+)/)!;
  const [w, h] = [Number(size[1]), Number(size[2])];
  expect(w).toBeGreaterThanOrEqual(720);
  expect(w).toBeLessThanOrEqual(1440);
  expect(h).toBeGreaterThan(w);

  const dl = page.waitForEvent("download");
  await page.getByTestId("dl-wall-download").click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe("dreamlive-our-sea-facing-home-in-goa-lock.png");
  const png = readFileSync(await file.path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([w, h]);
  await expect(page.getByTestId("dl-wall-note")).toContainText("Lock screen picture saved");

  await page.reload();
  await expect(page.getByTestId("dl-wall-canvas")).toHaveAttribute("data-design", "magazine");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("dilo-dreamlive:v1")!).dreams[0].wall);
  expect(saved).toMatchObject({ spec: 1, design: "magazine" });
});

test("a dream that isn't on this phone shows a clear message", async ({ page }) => {
  await page.goto("/dreamlive/wallpaper/?id=nope");
  await expect(page.getByTestId("dl-missing")).toBeVisible();
});

for (const width of [360, 390, 412]) {
  test(`wallpaper page fits a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await seed(page);
    await page.goto("/dreamlive/wallpaper/?id=dr_a");
    await expect(page.getByTestId("dl-wall-canvas")).toBeVisible();
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(over).toBeLessThanOrEqual(0);
  });
}
