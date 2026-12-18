import { expect, test, type Page } from "@playwright/test";
import { countdown, suggestAffirmation } from "../lib/dreamlive/types";

// DILO DreamLive step 1 (18 Dec 2026): private dream board on the phone — create, edit, countdown,
// reorder, pause, achieve, archive, delete, photos up to 400 KB without location data. Works without signing in.

const NOW = new Date("2026-12-18T10:00:00+05:30");

/** A big, noisy camera-like JPEG (so compression really has to work). */
async function bigPhoto(page: Page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 3000; c.height = 4000;
    const x = c.getContext("2d")!; const img = x.createImageData(3000, 4000);
    for (let i = 0; i < img.data.length; i += 4) { img.data[i] = (i * 7) % 255; img.data[i + 1] = Math.random() * 255; img.data[i + 2] = (i >> 9) % 255; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    return c.toDataURL("image/jpeg", 0.95).split(",")[1];
  });
  return { name: "villa.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") };
}

async function addDream(page: Page, o: { cat?: string; title: string; date?: string }) {
  await page.getByTestId("dl-new").click();
  await expect(page.getByTestId("dl-form")).toBeVisible();
  if (o.cat) await page.getByTestId(`dl-cat-${o.cat}`).click();
  await page.getByTestId("dl-title-input").fill(o.title);
  if (o.date) await page.getByTestId("dl-date").fill(o.date);
  await page.getByTestId("dl-save").click();
  await expect(page.getByTestId("dl-card").filter({ hasText: o.title })).toBeVisible();
}

test.use({ timezoneId: "Asia/Kolkata" });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("countdown counts whole days in the dream's own time zone", () => {
  expect(countdown({ targetDate: "2028-12-31", timezone: "Asia/Kolkata" }, NOW)).toEqual({ state: "future", days: 744 });
  expect(countdown({ targetDate: "2026-12-18", timezone: "Asia/Kolkata" }, NOW)).toEqual({ state: "today", days: 0 });
  expect(countdown({ targetDate: "2026-12-10", timezone: "Asia/Kolkata" }, NOW)).toEqual({ state: "passed", days: 8 });
  expect(countdown({ targetDate: "", timezone: "Asia/Kolkata" }, NOW).state).toBe("none");
  // 18 Dec 00:30 in India is still 17 Dec in New York.
  const late = new Date("2026-12-18T00:30:00+05:30");
  expect(countdown({ targetDate: "2026-12-18", timezone: "America/New_York" }, late)).toEqual({ state: "future", days: 1 });
  expect(suggestAffirmation("My dream villa")).toBe("Every day I take one more step toward my dream villa.");
});

test("works without signing in: empty board, then a full dream with photo, steps and progress", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/dreamlive/");
  await expect(page.getByTestId("dl-empty")).toBeVisible();
  await expect(page.getByRole("status").first()).toContainText("DEMO DATA");

  await page.getByTestId("dl-new").click();
  await page.getByTestId("dl-save").click();
  await expect(page.getByTestId("dl-error")).toHaveText("Please give your dream a name.");

  await page.getByTestId("dl-title-input").fill("My dream villa in Kasauli");
  await page.getByTestId("dl-date").fill("2028-12-31");
  await page.getByTestId("dl-time").fill("10:00");
  const zone = page.getByTestId("dl-zone");
  await expect(zone).toHaveValue(/^Asia\/(Kolkata|Calcutta)$/); // the phone's own zone by default (Chromium says "Calcutta")
  const own = await zone.inputValue();
  await zone.selectOption("Asia/Tokyo");
  await zone.selectOption(own);
  await page.getByTestId("dl-suggest").click();
  await expect(page.getByTestId("dl-affirmation")).toHaveValue(/one more step toward my dream villa in Kasauli/);
  await page.getByTestId("dl-photo-input").setInputFiles(await bigPhoto(page));
  const preview = page.getByTestId("dl-photo-input-preview");
  await expect(preview).toBeVisible({ timeout: 20_000 });
  const photo = await preview.evaluate((img: HTMLImageElement) => ({ src: img.src, w: img.naturalWidth, h: img.naturalHeight }));
  expect(Math.max(photo.w, photo.h)).toBeLessThanOrEqual(2160);
  expect(Math.floor(((photo.src.length - photo.src.indexOf(",") - 1) * 3) / 4)).toBeLessThanOrEqual(400 * 1024);
  expect(photo.src.startsWith("data:image/jpeg")).toBe(true); // re-encoded on the phone: no EXIF kept

  await page.getByTestId("dl-more").locator("summary").click();
  await page.getByTestId("dl-amount").fill("₹2,00,00,000");
  await expect(page.getByTestId("dl-amount")).toHaveValue("20000000");
  await page.getByTestId("dl-progress-input").fill("25");
  await page.getByTestId("dl-milestones-input").fill("Save the first ₹5 lakh");
  await page.getByTestId("dl-milestones-add").click();
  await page.getByTestId("dl-actions-input").fill("Visit 3 locations");
  await page.getByTestId("dl-actions-input").press("Enter");
  await page.getByTestId("dl-save").click();

  const card = page.getByTestId("dl-card");
  await expect(card).toHaveCount(1);
  await expect(card.getByTestId("dl-title")).toHaveText("My dream villa in Kasauli");
  await expect(card).toContainText("31 December 2028 · 10:00 AM");
  await expect(card.getByTestId("dl-left")).toContainText("744 days to go");
  await expect(card.getByTestId("dl-progress")).toContainText("25% done");
  await expect(card.getByTestId("dl-next")).toHaveText("Next step: Visit 3 locations");
  await expect(card).not.toContainText("20000000"); // the amount is private
  await expect(card.getByTestId("dl-photo")).toBeVisible();

  await page.reload(); // saved on this phone, photo too
  await expect(page.getByTestId("dl-card").getByTestId("dl-photo")).toBeVisible();
  await expect(page.getByTestId("dl-card")).toContainText("744 days to go");
  expect(errors).toEqual([]);
});

test("edit keeps everything; a custom category; a passed date offers a new one without blame", async ({ page }) => {
  await page.goto("/dreamlive/");
  await addDream(page, { cat: "travel", title: "Japan trip", date: "2026-12-10" });
  const card = page.getByTestId("dl-card");
  await expect(card.getByTestId("dl-left")).toContainText("The date has passed — set a new one?");
  await expect(card).not.toContainText(/fail|missed/i);

  await card.getByTestId("dl-edit").click();
  await expect(page.getByTestId("dl-title-input")).toHaveValue("Japan trip");
  await expect(page.getByTestId("dl-cat-travel")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("dl-cat-custom").click();
  await page.getByTestId("dl-save").click();
  await expect(page.getByTestId("dl-error")).toHaveText("Please name your own category.");
  await page.getByTestId("dl-custom").fill("Learn Japanese");
  await page.getByTestId("dl-date").fill("2027-04-01");
  await page.getByTestId("dl-save").click();
  await expect(card).toContainText("LEARN JAPANESE", { ignoreCase: true });
  await expect(card.getByTestId("dl-left")).toContainText("104 days to go");
});

test("reorder, pause, achieve, archive, restore and delete (with a confirm)", async ({ page }) => {
  await page.goto("/dreamlive/");
  await addDream(page, { title: "Dream A" });
  await addDream(page, { cat: "car", title: "Dream B" }); // newest goes on top
  await expect(page.getByTestId("dl-title")).toHaveText(["Dream B", "Dream A"]);
  await page.getByRole("button", { name: "Move Dream A up" }).click();
  await expect(page.getByTestId("dl-title")).toHaveText(["Dream A", "Dream B"]);
  await page.reload();
  await expect(page.getByTestId("dl-title")).toHaveText(["Dream A", "Dream B"]);

  const a = page.getByTestId("dl-card").filter({ hasText: "Dream A" });
  await a.getByTestId("dl-pause").click();
  await expect(a).toHaveAttribute("data-status", "paused");
  await a.getByTestId("dl-pause").click();
  await expect(a).toHaveAttribute("data-status", "active");
  await a.getByTestId("dl-achieve").click();
  await expect(page.getByRole("heading", { name: /Achieved/ })).toBeVisible();
  await expect(a.getByTestId("dl-left")).toContainText("Achieved 18 December 2026");

  const b = page.getByTestId("dl-card").filter({ hasText: "Dream B" });
  await b.getByTestId("dl-archive").click();
  await expect(page.getByTestId("dl-archived")).toContainText("Archived (1)");
  await page.getByTestId("dl-archived").locator("summary").click();
  await b.getByTestId("dl-restore").click();
  await expect(b).toHaveAttribute("data-status", "active");

  await b.getByTestId("dl-delete").click();
  await expect(b).toBeVisible(); // nothing deleted until confirmed
  await b.getByTestId("dl-delete-yes").click();
  await expect(page.getByTestId("dl-card")).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId("dl-card")).toHaveCount(1);
});

test("cancel throws away a new photo; an unknown id says so", async ({ page }) => {
  await page.goto("/dreamlive/");
  await page.getByTestId("dl-new").click();
  await page.getByTestId("dl-photo-input").setInputFiles(await bigPhoto(page));
  await expect(page.getByTestId("dl-photo-input-preview")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("dl-cancel").click();
  await expect(page.getByTestId("dl-empty")).toBeVisible();
  const left = await page.evaluate(() => new Promise<number>((ok) => {
    const r = indexedDB.open("dilo-dreamlive", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("photos");
    r.onsuccess = () => { const q = r.result.transaction("photos").objectStore("photos").count(); q.onsuccess = () => ok(q.result); };
  }));
  expect(left).toBe(0);
  await page.goto("/dreamlive/edit/?id=nope");
  await expect(page.getByTestId("dl-missing")).toBeVisible();
});

test("Daily has a DreamLive tile that opens the board", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await page.goto("/daily/");
  await page.getByTestId("tile-dreamlive").getByRole("link").click();
  await expect(page.getByTestId("dl-hero")).toBeVisible();
});

for (const width of [360, 390, 412]) {
  test(`fits a ${width}px phone with 44 px targets`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/dreamlive/");
    await addDream(page, { cat: "business", title: "A very long dream name that keeps going to test wrapping on small phones", date: "2030-01-01" });
    for (const path of ["/dreamlive/", "/dreamlive/edit/"]) {
      await page.goto(path);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, path).toBeLessThanOrEqual(0);
      const small = await page.evaluate(() => [...document.querySelectorAll("main button, main a, main summary")]
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height < 44; })
        .map((el) => (el.textContent || "").trim().slice(0, 30)));
      expect(small, path).toEqual([]);
    }
  });
}
