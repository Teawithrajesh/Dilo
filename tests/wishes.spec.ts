import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { dreamLines } from "../lib/dreamLines";
import { openFamily } from "./helpers/home";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await openFamily(page);
}
async function switchTo(page: Page, full: string) {
  await tab(page, "Profile").click();
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await openFamily(page);
}
/** The organiser ticks off every wish that is still open. */
async function coverAll(page: Page) {
  await expect(page.getByTestId("wish").first()).toBeVisible();
  const open = page.getByRole("button", { name: "Mark covered" });
  for (let n = await open.count(); n > 0; n--) { await open.first().click(); await expect(open).toHaveCount(n - 1); }
}
const today = (page: Page) => page.evaluate(() => ({ d: new Date().getDate(), m: new Date().getMonth() + 1 }));
async function setBirthday(page: Page, d: number, m: number, share: boolean) {
  await tab(page, "Profile").click();
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("Birthday day").selectOption(String(d));
  await page.getByLabel("Birthday month").selectOption(String(m));
  const box = page.getByRole("checkbox", { name: /Tell my communities/ });
  if (share) await box.check(); else await box.uncheck();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Profile saved" })).toBeVisible();
}

test("every wish came true: DILO's congratulations card fits the dream, and everyone is told", async ({ page }) => {
  await signInAs(page, "Amit Sharma"); // organiser of Dadi's 75th
  await page.getByTestId("event-card").filter({ hasText: "Dadi's 75th Birthday" }).first().click();
  await expect(page.getByTestId("celebration-banner")).toHaveCount(0);
  await coverAll(page);
  const card = page.getByTestId("celebration-banner");
  await expect(card).toHaveAttribute("data-kind", "birthday");
  await expect(card).toContainText("Congratulations from DILO");
  await expect(card).toContainText("सपना सच हुआ!");
  await expect(card).toContainText("आप सबने मिलकर इसे सच किया");
  const first = await card.getByTestId("dream-line").locator("blockquote").textContent();
  expect(dreamLines.birthday.map((l) => l.hi)).toContain(first);
  await card.getByRole("button", { name: "↻ एक और line" }).click();
  const second = await card.getByTestId("dream-line").locator("blockquote").textContent();
  expect(second).not.toBe(first);
  expect(dreamLines.birthday.map((l) => l.hi)).toContain(second);
  // never says DILO gave or handled money
  await expect(card).not.toContainText(/DILO (paid|gave|sent|received)/i);

  // every member gets a notice that opens the celebration
  await page.getByRole("link", { name: "Sharma Family" }).click();
  await switchTo(page, "Neha Verma");
  await tab(page, "Notifications").click();
  const notice = page.getByTestId("notice").filter({ hasText: "Every wish for Dadi's 75th Birthday came true! DILO की ओर से बधाई" });
  await expect(notice).toBeVisible();
  await notice.getByRole("link").click();
  await expect(page).toHaveURL(/\/event\/\?id=dadi-birthday$/);
  await expect(page.getByTestId("celebration-banner")).toBeVisible();
});

test("a wedding gets wedding lines", async ({ page }) => {
  await signInAs(page, "Priya Sharma"); // organiser of Anjali's Wedding
  await page.getByTestId("event-card").filter({ hasText: "Anjali's Wedding" }).first().click();
  await coverAll(page);
  const card = page.getByTestId("celebration-banner");
  await expect(card).toHaveAttribute("data-kind", "wedding");
  const line = await card.getByTestId("dream-line").locator("blockquote").textContent();
  expect(dreamLines.wedding.map((l) => l.hi)).toContain(line);
  const r = await new AxeBuilder({ page }).include('[data-testid="celebration-banner"]').withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
});

test("community members are told about a shared birthday; not shared = not told", async ({ page }) => {
  // Demo: Amit's birthday is today and shared.
  await signInAs(page, "Priya Sharma");
  await tab(page, "Notifications").click();
  await expect(page.getByTestId("notice").filter({ hasText: "आज Amit Sharma का जन्मदिन है" })).toBeVisible();
  await page.getByRole("button", { name: "Mark all read" }).click();
  await expect(page.locator('[data-testid="notice"][data-unread]')).toHaveCount(0);

  // Neha sets today's birthday but does NOT share it: Priya is not told.
  await switchTo(page, "Neha Verma");
  const t = await today(page);
  await setBirthday(page, t.d, t.m, false);
  await expect(page.getByTestId("profile-birthday")).toContainText("only me");
  await switchTo(page, "Priya Sharma");
  await tab(page, "Notifications").click();
  await expect(page.getByTestId("notice").filter({ hasText: "Neha Verma का जन्मदिन" })).toHaveCount(0);

  // Now Neha shares it: Priya is told.
  await switchTo(page, "Neha Verma");
  await setBirthday(page, t.d, t.m, true);
  await switchTo(page, "Priya Sharma");
  await tab(page, "Notifications").click();
  await expect(page.getByTestId("notice").filter({ hasText: "आज Neha Verma का जन्मदिन है" })).toBeVisible();

  // Ravi is not in Sharma Family, so he isn't told.
  await switchTo(page, "Ravi Kumar");
  await tab(page, "Notifications").click();
  await expect(page.getByTestId("notice").filter({ hasText: "का जन्मदिन है" })).toHaveCount(0);
});

test("your own birthday: Home opens with DILO's wishes, and Close keeps it closed today", async ({ page }) => {
  await signInAs(page, "Amit Sharma"); // demo: today
  const card = page.getByTestId("birthday-card");
  await expect(card).toContainText("जन्मदिन मुबारक हो, Amit!");
  await expect(card).toContainText("Happy Birthday from DILO");
  const r = await new AxeBuilder({ page }).include('[data-testid="birthday-card"]').withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
  await card.getByRole("button", { name: /धन्यवाद/ }).click();
  await expect(card).toHaveCount(0);
  await tab(page, "Communities").click();
  await tab(page, "Home").click();
  await expect(page.getByTestId("birthday-card")).toHaveCount(0);
  // other days: no card
  await switchTo(page, "Priya Sharma");
  await expect(page.getByTestId("birthday-card")).toHaveCount(0);
});

test("onboarding asks for the birthday (optional) and checks the date", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Ravi Kumar/ }).click();
  await expect(page).toHaveURL(/\/onboarding\/$/);
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  const t = await today(page);
  await page.getByLabel("Birthday day").selectOption(String(t.d));
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "both the day and the month" })).toBeVisible();
  await page.getByLabel("Birthday month").selectOption(String(t.m));
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await expect(page.getByTestId("birthday-card")).toContainText("जन्मदिन मुबारक हो, Ravi!");
});

test("a date that doesn't exist (31 February) is refused", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await tab(page, "Profile").click();
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("Birthday day").selectOption("31");
  await page.getByLabel("Birthday month").selectOption("2");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "real date" })).toBeVisible();
});
