import { expect, test, type Page } from "@playwright/test";

// DILO DreamLive live countdown page (19 Dec 2026): ticks every second, in the dream's own time zone.

const NOW = new Date("2026-12-19T10:00:00+05:30");
const WHY = "Because my family deserves a calm place";

type Seed = { id: string; title: string; targetDate: string; targetTime?: string; timezone?: string; status?: string };
async function seed(page: Page, list: Seed[]) {
  await page.goto("/dreamlive/");
  await page.evaluate(({ list, why }) => {
    const now = new Date().toISOString();
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify({ v: 1, dreams: list.map((d, i) => ({
      customCategory: "", why, amount: "5000000", affirmation: "One step every day.", photo: "", personalPhoto: "", milestones: [], actions: [],
      progress: 0, onWallpaper: true, achievedOn: "", version: 1, createdAt: now, updatedAt: now, category: "home", sort: i,
      targetTime: "", timezone: "Asia/Kolkata", status: "active", ...d })) }));
  }, { list, why: WHY });
  await page.clock.pauseAt(NOW);
}

test.use({ timezoneId: "Asia/Kolkata" });
// Start a minute early, then stop the clock exactly at NOW (after seeding), so every second is under the test's control.
test.beforeEach(async ({ page }) => { await page.clock.install({ time: new Date(NOW.getTime() - 60_000) }); });

const val = (page: Page, k: string) => page.getByTestId(`dl-live-${k}`).locator("p").first();

test("the countdown ticks every second to the exact time", async ({ page }) => {
  await seed(page, [{ id: "dr_a", title: "Our sea-facing home in Goa", targetDate: "2026-12-21", targetTime: "18:30" }]);
  await page.goto("/dreamlive/live/?id=dr_a");
  await expect(page.getByTestId("dl-live-title")).toHaveText("Our sea-facing home in Goa");
  await expect(val(page, "days")).toHaveText("2");
  await expect(val(page, "hours")).toHaveText("08");
  await expect(val(page, "minutes")).toHaveText("30");
  await expect(val(page, "seconds")).toHaveText("00");
  await page.clock.runFor(1000);
  await expect(val(page, "seconds")).toHaveText("59");
  await expect(val(page, "minutes")).toHaveText("29");
  await page.clock.runFor(60_000);
  await expect(val(page, "minutes")).toHaveText("28");
  await expect(page.getByTestId("dl-live-date")).toHaveText("21 December 2026 · 6:30 PM (Asia/Kolkata)");
  await expect(page.getByText("DEMO DATA").or(page.getByText("EARLY VERSION")).first()).toBeVisible();
  // Private things never show.
  const text = await page.locator("body").innerText();
  expect(text).not.toContain(WHY);
  expect(text).not.toContain("50,00,000");
  expect(text).not.toContain("5000000");
});

test("counts in the dream's own time zone, and big numbers read the Indian way", async ({ page }) => {
  await seed(page, [
    { id: "dr_ny", title: "New York trip", targetDate: "2026-12-20", timezone: "America/New_York" },
    { id: "dr_far", title: "Far dream", targetDate: "2030-01-01" },
  ]);
  await page.goto("/dreamlive/live/?id=dr_ny");
  // Midnight 20 Dec in New York = 10:30 AM 20 Dec in India: 1 day 0 h 30 min from 10:00 AM on 19 Dec.
  await expect(val(page, "days")).toHaveText("1");
  await expect(val(page, "hours")).toHaveText("00");
  await expect(val(page, "minutes")).toHaveText("30");
  await page.getByTestId("dl-live-next").click();
  await expect(page.getByTestId("dl-live-title")).toHaveText("Far dream");
  await expect(val(page, "days")).toHaveText("1,108");
});

test("today, passed and no-date states; only active dreams; arrows and keys move between dreams", async ({ page }) => {
  await seed(page, [
    { id: "dr_t", title: "Today dream", targetDate: "2026-12-19" },
    { id: "dr_p", title: "Old date", targetDate: "2026-12-10" },
    { id: "dr_n", title: "No date", targetDate: "" },
    { id: "dr_x", title: "Paused one", targetDate: "2027-01-01", status: "paused" },
  ]);
  await page.goto("/dreamlive/live/");
  await expect(page.getByTestId("dl-live-today")).toContainText("Today is the day");
  await expect(page.getByTestId("dl-live-pos")).toHaveText("1 / 3");
  await page.getByTestId("dl-live-next").click();
  await expect(page.getByTestId("dl-live-passed")).toContainText("passed 9 days ago");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("dl-live-nodate")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("dl-live-title")).toHaveText("Today dream"); // wraps round
  await page.getByTestId("dl-live-prev").click();
  await expect(page.getByTestId("dl-live-title")).toHaveText("No date");
  await expect(page.getByText("Paused one")).toHaveCount(0);
});

test("dashboard link, home-screen help, no sideways scroll, and an empty state", async ({ page }) => {
  await seed(page, [{ id: "dr_a", title: "Goa home", targetDate: "2027-03-01" }]);
  await page.goto("/dreamlive/");
  await page.getByTestId("dl-live-link").click();
  await expect(page).toHaveURL(/\/dreamlive\/live\/\?id=dr_a/);
  await expect(page.getByTestId("dl-live-timer")).toBeVisible();
  await expect(page.getByTestId("dl-live-edit")).toHaveAttribute("href", "/dreamlive/edit/?id=dr_a");
  await expect(page.getByTestId("dl-live-help")).toHaveCount(0);
  await page.getByTestId("dl-live-howto").click();
  await expect(page.getByTestId("dl-live-help")).toContainText("Add to Home screen");
  await expect(page.getByTestId("dl-live-help")).toContainText("not your wallpaper");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.evaluate(() => localStorage.removeItem("dilo-dreamlive:v1"));
  await page.reload();
  await expect(page.getByTestId("dl-live-empty")).toBeVisible();
});
