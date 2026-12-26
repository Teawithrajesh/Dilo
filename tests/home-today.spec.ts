import { expect, test, type Page } from "@playwright/test";
import { openFamily } from "./helpers/home";

async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await openFamily(page);
}
const today = (page: Page) => page.getByTestId("today-card");
const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });

test("Home greets in Hindi with today's date", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await expect(page.getByText("नमस्ते Priya 👋")).toBeVisible();
  await expect(page.getByTestId("today-date")).not.toBeEmpty();
});

test("Today card: someone's birthday today → one tap wish, and they are told", async ({ page }) => {
  await signInAs(page, "Priya Sharma"); // Amit (Sharma Family) has his birthday today in the demo
  await expect(today(page)).toContainText("आज Amit का जन्मदिन है");
  await today(page).getByRole("button", { name: "🎉 Wish भेजें" }).click();
  await expect(today(page).getByRole("status")).toHaveText("✓ Wish भेज दी · Wished");
  // Amit gets it in his notifications
  await tab(page, "Profile").click();
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: /^Amit Sharma/ }).click();
  await tab(page, "Notifications").click();
  await expect(page.getByText("Priya Sharma wished you a happy birthday!", { exact: false })).toBeVisible();
});

test("Today card: no birthday today → the next celebration with its countdown and dream", async ({ page }) => {
  await signInAs(page, "Amit Sharma"); // his own birthday: the birthday card greets him; Today shows what's next
  await expect(page.getByTestId("birthday-card")).toBeVisible();
  await expect(today(page)).not.toContainText("का जन्मदिन है");
  await expect(today(page)).toContainText("wishes पूरे");
  await expect(today(page)).toContainText(/दिन बाकी|कल है|आज है/);
  await today(page).getByTestId("today-open").click();
  await expect(page).toHaveURL(/\/event\/\?id=/);
});

test("Today card: someone with no groups is helped to start one", async ({ page }) => {
  await signInAs(page, "Ravi Kumar");
  await expect(today(page)).toContainText("अपनों का पहला group बनाएँ");
  await today(page).getByRole("link", { name: "+ Group बनाएँ" }).click();
  await expect(page).toHaveURL(/\/communities\/new\/$/);
});

test("the admin has no Today card", async ({ page }) => {
  await signInAs(page, "DILO Admin");
  await expect(page.getByTestId("admin-card")).toBeVisible();
  await expect(today(page)).toHaveCount(0);
});

test("Coming up: celebrations with a countdown, in one row you can swipe", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  const row = page.getByTestId("coming-up");
  await expect(row.getByTestId("event-card")).toHaveCount(3);
  await expect(row.getByTestId("countdown").first()).toContainText(/दिन|कल|आज/);
  // a row, not a long list: the cards sit side by side and the page never scrolls sideways
  const [a, b] = [await row.getByTestId("event-card").nth(0).boundingBox(), await row.getByTestId("event-card").nth(1).boundingBox()];
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
  expect(b!.x).toBeGreaterThan(a!.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
