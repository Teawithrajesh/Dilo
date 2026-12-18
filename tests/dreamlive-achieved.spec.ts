import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { daysBetween } from "../lib/dreamlive/types";

// DILO DreamLive step 4 (18 Dec 2026): achievement gallery — mark achieved, real-life photo, date, story,
// and a private "Dream vs Real" card (1080 × 1350) to save or share.

const NOW = new Date("2026-12-18T10:00:00+05:30");
const WHY = "Because my family deserves a calm place";

async function seed(page: Page, patch: Record<string, unknown> = {}) {
  await page.goto("/dreamlive/");
  await page.evaluate(([why, patch]) => {
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify({ v: 1, dreams: [{
      id: "dr_a", category: "home", customCategory: "", title: "Our sea-facing home in Goa", why, targetDate: "2028-12-31", targetTime: "",
      timezone: "Asia/Kolkata", amount: "5000000", affirmation: "", photo: "", personalPhoto: "", milestones: [], actions: [], progress: 60,
      status: "active", onWallpaper: true, achievedOn: "", sort: 0, version: 1, createdAt: "2024-09-01T10:00:00.000Z", updatedAt: "2024-09-01T10:00:00.000Z", ...patch,
    }] }));
  }, [WHY, patch] as const);
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("dilo-dreamlive:v1")!).dreams[0] ?? null);
const photoCount = (page: Page) => page.evaluate(() => new Promise<number>((ok) => {
  const r = indexedDB.open("dilo-dreamlive", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("photos");
  r.onsuccess = () => { const q = r.result.transaction("photos").objectStore("photos").count(); q.onsuccess = () => ok(q.result); };
}));
const recordText = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { __drawn: string[] };
  w.__drawn = [];
  const orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t: string, ...rest: [number, number]) { w.__drawn.push(String(t)); return orig.call(this, t, ...rest); };
});
const drawn = (page: Page) => page.evaluate(() => (window as unknown as { __drawn: string[] }).__drawn.join(" "));
const clearDrawn = (page: Page) => page.evaluate(() => { (window as unknown as { __drawn: string[] }).__drawn = []; });

/** A small real JPEG made in the page. */
async function photo(page: Page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 800; c.height = 1000;
    const x = c.getContext("2d")!; const g = x.createLinearGradient(0, 0, 800, 1000); g.addColorStop(0, "#f4a"); g.addColorStop(1, "#24f");
    x.fillStyle = g; x.fillRect(0, 0, 800, 1000);
    return c.toDataURL("image/jpeg", 0.9).split(",")[1];
  });
  return { name: "keys.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") };
}

test.use({ timezoneId: "Asia/Kolkata" });
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("days from dream to real", () => {
  expect(daysBetween("2024-09-01", "2026-12-10")).toBe(830);
  expect(daysBetween("2026-12-18", "2026-12-18")).toBe(0);
});

test("achieve on the dashboard → real photo, story, date → saved in the gallery", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await seed(page);
  await page.goto("/dreamlive/");
  await page.getByTestId("dl-achieve").click();
  await page.getByTestId("dl-celebrate-link").click();
  await expect(page).toHaveURL(/\/dreamlive\/achieved\/\?id=dr_a/);
  await expect(page.getByRole("status").first()).toContainText("DEMO DATA");
  await expect(page.getByTestId("dl-celebrate")).toContainText("You did it!");
  await expect(page.getByTestId("dl-took")).toHaveText("838 days from dream to real");

  await page.getByTestId("dl-ach-date").fill("2027-01-05");
  await page.getByTestId("dl-ach-save").click();
  await expect(page.getByTestId("dl-ach-error")).toContainText("isn't in the future");

  await page.getByTestId("dl-ach-date").fill("2026-12-10");
  await page.getByTestId("dl-ach-story").fill("On a rainy evening the keys were finally ours.");
  await page.getByTestId("dl-ach-photo-input").setInputFiles(await photo(page));
  await expect(page.getByTestId("dl-ach-photo-preview")).toBeVisible();
  await expect(page.getByTestId("dl-ach-story")).toHaveValue("On a rainy evening the keys were finally ours."); // the photo doesn't wipe the story
  await page.getByTestId("dl-ach-save").click();
  await expect(page.getByTestId("dl-ach-note")).toContainText("Saved");
  const d = await stored(page);
  expect(d).toMatchObject({ status: "achieved", achievedOn: "2026-12-10", progress: 100, achievement: { story: "On a rainy evening the keys were finally ours.", shareStory: false } });
  expect(d.achievement.photo).toMatch(/^ph_/);

  await page.getByTestId("dl-ach-back").click();
  await expect(page.getByTestId("dl-gallery-item")).toHaveCount(1);
  await expect(page.getByTestId("dl-gallery-item")).toContainText("Achieved 10 December 2026");
  await page.goto("/dreamlive/");
  await page.getByTestId("dl-gallery-link").click();
  await expect(page.getByTestId("dl-gallery-item")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("the card: story only when switched on; never the amount or the why; 1080 × 1350 PNG", async ({ page }) => {
  await recordText(page);
  await seed(page, { status: "achieved", achievedOn: "2026-12-10", achievement: { story: "My private story", photo: "", shareStory: false } });
  await page.goto("/dreamlive/achieved/?id=dr_a");
  await expect(page.getByTestId("dl-ach-card")).toBeVisible();
  await expect.poll(() => drawn(page)).toContain("830 days from dream to real");
  let text = await drawn(page);
  expect(text).toContain("Our sea-facing home in Goa");
  expect(text).toContain("Dreamed 1 September 2024");
  for (const secret of ["My private story", "5000000", "50,00,000", WHY]) expect(text).not.toContain(secret);

  await clearDrawn(page);
  await page.getByTestId("dl-ach-share-story").check();
  await expect.poll(() => drawn(page)).toContain("My private story");
  text = await drawn(page);
  expect(text).not.toContain(WHY);

  const dl = page.waitForEvent("download");
  await page.getByTestId("dl-ach-download").click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe("dreamlive-achieved-our-sea-facing-home-in-goa.png");
  const png = readFileSync(await file.path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1350]);
});

test("photos are cleaned up: Cancel drops a new one, replacing drops the old one, deleting the dream drops all", async ({ page }) => {
  await seed(page, { status: "achieved", achievedOn: "2026-12-10" });
  await page.goto("/dreamlive/achieved/?id=dr_a");
  const before = await photoCount(page);
  await page.getByTestId("dl-ach-photo-input").setInputFiles(await photo(page));
  await expect(page.getByTestId("dl-ach-photo-preview")).toBeVisible();
  expect(await photoCount(page)).toBe(before + 1);
  await page.getByTestId("dl-ach-back").click();
  await expect(page.getByTestId("dl-gallery")).toBeVisible();
  await expect.poll(() => photoCount(page)).toBe(before);

  await page.goto("/dreamlive/achieved/?id=dr_a");
  await page.getByTestId("dl-ach-photo-input").setInputFiles(await photo(page));
  await expect(page.getByTestId("dl-ach-photo-preview")).toBeVisible();
  await page.getByTestId("dl-ach-save").click();
  const first = (await stored(page)).achievement.photo;
  await page.getByTestId("dl-ach-photo-input").setInputFiles(await photo(page));
  await expect.poll(() => photoCount(page)).toBe(before + 2);
  await page.getByTestId("dl-ach-save").click();
  expect((await stored(page)).achievement.photo).not.toBe(first);
  await expect.poll(() => photoCount(page)).toBe(before + 1);

  await page.goto("/dreamlive/");
  await page.getByTestId("dl-delete").click();
  await page.getByTestId("dl-delete-yes").click();
  await expect(page.getByTestId("dl-empty")).toBeVisible();
  await expect.poll(() => photoCount(page)).toBe(before);
});

test("empty gallery and unknown dream", async ({ page }) => {
  await seed(page);
  await page.goto("/dreamlive/achieved/");
  await expect(page.getByTestId("dl-gallery-empty")).toBeVisible();
  await page.goto("/dreamlive/achieved/?id=nope");
  await expect(page.getByTestId("dl-missing")).toBeVisible();
});

for (const width of [360, 390, 412]) {
  test(`achievement page fits a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await seed(page, { status: "achieved", achievedOn: "2026-12-10" });
    for (const url of ["/dreamlive/achieved/", "/dreamlive/achieved/?id=dr_a"]) {
      await page.goto(url);
      await expect(page.locator("main")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    }
  });
}
