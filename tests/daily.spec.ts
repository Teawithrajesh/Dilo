import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { dailyHoroscope, signFor } from "../lib/horoscope";
import { itemsBetween } from "../lib/calendar";
import { PAYMENT_BLOCKED } from "../lib/paymentGuard";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });
const go = (page: Page, url: string) => page.evaluate((u) => (window as unknown as { next: { router: { push: (x: string) => void } } }).next.router.push(u), url);
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}

test("Daily: calendar + horoscope are live; What to wear and Mirror are gone", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await tab(page, "Daily").click();
  await expect(page.getByTestId("daily-hero")).toContainText("हर दिन, आपके साथ");
  await expect(page.getByTestId("tile-calendar")).toHaveAttribute("data-status", "live");
  await expect(page.getByTestId("tile-horoscope")).toHaveAttribute("data-status", "live");
  await expect(page.getByTestId("tile-dreamlive")).toHaveAttribute("data-status", "live");
  for (const id of ["places", "reviews", "diet"]) await expect(page.getByTestId(`tile-${id}`)).toHaveAttribute("data-status", "soon");
  await expect(page.getByTestId("tile-style")).toHaveCount(0);
  await expect(page.getByTestId("tile-mirror")).toHaveCount(0);
  // Neha has no birthday yet → nudge to add it
  await expect(page.getByTestId("daily-horoscope-cta")).toBeVisible();
  const r = await page.request.get("/daily/mirror/");
  expect(r.status()).toBe(404);
});

test("horoscope: only my own, from my birthday; needs a birthday first", async ({ page }) => {
  await signInAs(page, "Amit Sharma"); // demo: Amit's birthday is today
  await go(page, "/daily/");
  const now = await page.evaluate(() => ({ d: new Date().getDate(), m: new Date().getMonth() + 1 }));
  const h = dailyHoroscope(now.d, now.m);
  await expect(page.getByTestId("daily-horoscope")).toContainText(h.sign.hi);
  await page.getByTestId("daily-horoscope").click();
  await expect(page).toHaveURL(/\/daily\/horoscope\/$/);
  await expect(page.getByTestId("horoscope-card")).toHaveAttribute("data-sign", h.sign.id);
  await expect(page.getByTestId("horoscope-family")).toHaveText(h.family);
  await expect(page.getByTestId("horoscope-number")).toHaveText(String(h.luckyNumber));
  await expect(page.getByText("मनोरंजन")).toBeVisible();
  const a = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(a.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);

  await go(page, "/profile/");
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.waitForURL(/\/(home|onboarding)\/$/);
  await go(page, "/daily/horoscope/");
  await expect(page.getByTestId("horoscope-need-birthday")).toBeVisible();
});

test("horoscope rules: correct sun signs, same reading all day, changes next day", () => {
  expect(signFor(21, 3).id).toBe("aries");
  expect(signFor(19, 4).id).toBe("aries");
  expect(signFor(25, 12).id).toBe("capricorn");
  expect(signFor(15, 1).id).toBe("capricorn");
  expect(signFor(19, 2).id).toBe("pisces");
  expect(signFor(23, 8).id).toBe("virgo");
  const day = new Date(2026, 10, 30, 9), later = new Date(2026, 10, 30, 21), next = new Date(2026, 11, 1, 9);
  expect(dailyHoroscope(5, 6, day)).toEqual(dailyHoroscope(5, 6, later));
  const a = dailyHoroscope(5, 6, day), b = dailyHoroscope(5, 6, next);
  expect([a.family, a.work, a.care, a.luckyNumber].join()).not.toBe([b.family, b.work, b.care, b.luckyNumber].join());
});

test("calendar: celebrations, shared birthdays, my reminders; month navigation; payment details blocked", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await go(page, "/daily/calendar/");
  const next30 = page.getByTestId("cal-next30");
  // Amit shares his birthday (demo: today)
  await expect(next30).toContainText("Amit Sharma का जन्मदिन");
  await expect(next30.getByText("आज").first()).toBeVisible();
  // today's cell shows the item when picked (default)
  await expect(page.getByTestId("cal-picked")).toContainText("Amit Sharma का जन्मदिन");

  // add a reminder for tomorrow
  const tomorrow = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  await page.getByLabel("क्या याद दिलाना है?").fill("पापा की दवा लानी है");
  await page.getByLabel("तारीख़").fill(tomorrow);
  await page.getByRole("button", { name: "Reminder जोड़ें" }).click();
  await expect(page.getByRole("status").filter({ hasText: "जुड़ गया" })).toBeVisible();
  await expect(next30).toContainText("पापा की दवा लानी है");
  await expect(next30).toContainText("कल");
  // payment details refused
  await page.getByLabel("क्या याद दिलाना है?").fill("send to raj@okaxis");
  await page.getByRole("button", { name: "Reminder जोड़ें" }).click();
  await expect(page.getByRole("alert").filter({ hasText: PAYMENT_BLOCKED.slice(0, 30) })).toBeVisible();
  // month navigation
  const m0 = await page.getByTestId("cal-month").textContent();
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(page.getByTestId("cal-month")).not.toHaveText(m0!);
  await page.getByRole("button", { name: "Previous month" }).click();
  await expect(page.getByTestId("cal-month")).toHaveText(m0!);
  // remove
  await page.getByTestId("reminder").getByRole("button", { name: /हटाएँ/ }).click();
  await expect(page.getByTestId("reminder")).toHaveCount(0);
  // the Daily page shows what's coming
  await go(page, "/daily/");
  await expect(page.getByTestId("daily-soon")).toContainText("Amit Sharma का जन्मदिन");
  // no side-scroll, 44px targets, 5 tabs
  await go(page, "/daily/calendar/");
  await expect(page.getByRole("navigation", { name: "App" }).getByRole("link")).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const small = await page.locator("main a, main button, nav a").evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).map((e) => e.textContent?.trim()));
  expect(small).toEqual([]);
});

test("calendar: a birthday someone didn't share is not shown; yearly reminders repeat; 29 Feb in a normal year", async ({ page }) => {
  expect(itemsBetween("2027-02-01", "2027-03-01", [], [{ personId: "x", name: "X", d: 29, m: 2, mine: false }], []).map((i) => i.date)).toEqual(["2027-02-28"]);
  expect(itemsBetween("2027-01-01", "2028-12-31", [], [], [{ id: "1", title: "Anniversary", date: "2026-05-10", yearly: true }]).map((i) => i.date)).toEqual(["2027-05-10", "2028-05-10"]);
  expect(itemsBetween("2027-01-01", "2027-12-31", [], [], [{ id: "1", title: "Once", date: "2026-05-10", yearly: false }])).toEqual([]);

  // Neha sets today's birthday but doesn't share it → Priya's calendar doesn't show it
  await signInAs(page, "Neha Verma");
  const t = await page.evaluate(() => ({ d: new Date().getDate(), m: new Date().getMonth() + 1 }));
  await go(page, "/profile/");
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("Birthday day").selectOption(String(t.d));
  await page.getByLabel("Birthday month").selectOption(String(t.m));
  await page.getByRole("button", { name: "Save" }).click();
  await go(page, "/daily/calendar/");
  await expect(page.getByTestId("cal-next30")).toContainText("मेरा जन्मदिन");
  await go(page, "/profile/");
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.waitForURL(/\/(home|onboarding)\/$/);
  await go(page, "/daily/calendar/");
  await expect(page.getByTestId("cal-next30")).not.toContainText("Neha Verma का जन्मदिन");
});
