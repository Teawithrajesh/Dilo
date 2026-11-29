import { expect, test, type Page } from "@playwright/test";
import { PAYMENT_BLOCKED } from "../lib/paymentGuard";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
async function switchTo(page: Page, full: string) {
  await tab(page, "Profile").click();
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
/** Navigate inside the app without reloading (demo changes live in memory). */
const go = (page: Page, url: string) => page.evaluate((u) => (window as unknown as { next: { router: { push: (x: string) => void } } }).next.router.push(u), url);
const future = () => new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10);
const blockedMsg = PAYMENT_BLOCKED.slice(0, 30);

async function planSurpriseForNeha(page: Page) {
  await page.getByTestId("community-link").filter({ hasText: "Sharma Family" }).first().click();
  await page.getByTestId("add-celebration").getByRole("link", { name: "Birthday" }).click();
  await page.getByLabel("Celebration name").fill("Neha's Surprise Birthday");
  await page.getByLabel("Date").fill(future());
  await page.getByLabel("Who is it for?").selectOption({ label: "Neha Verma" });
  await page.getByTestId("surprise-toggle").getByRole("checkbox").check();
  // Neha's Wish Box: tap a dream to use it
  await page.getByTestId("wishbox-picker").getByRole("button", { name: "A laptop for my studies" }).click();
  await expect(page.getByLabel("Dream wish")).toHaveValue("A laptop for my studies");
  await page.getByLabel("Estimated budget").fill("45000");
  await page.getByRole("button", { name: /Create birthday dream/ }).click();
  await expect(page).toHaveURL(/\/event\/\?id=neha-s-surprise-birthday-/);
  return new URL(page.url()).pathname + new URL(page.url()).search;
}

test("surprise: hidden from Neha everywhere until the organiser reveals it", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  const url = await planSurpriseForNeha(page);
  await expect(page.getByTestId("surprise-panel")).toContainText("Surprise for Neha");
  await expect(page.getByTestId("dream")).toContainText("A laptop for my studies");

  // Amit (moderator, not the organiser) knows, but can't reveal it
  await page.getByRole("link", { name: "Sharma Family" }).click();
  await switchTo(page, "Amit Sharma");
  await tab(page, "Notifications").click();
  await expect(page.getByTestId("notice").filter({ hasText: "🤫 Surprise for Neha" })).toBeVisible();
  await go(page, url);
  await expect(page.getByTestId("surprise-panel")).toBeVisible();
  await expect(page.getByRole("button", { name: /Reveal the surprise/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Record a contribution" }).click();
  await page.getByLabel("Amount you gave (₹)").fill("5000");
  await page.getByRole("button", { name: "Record contribution" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Recorded" })).toBeVisible();

  // Neha sees nothing: not on Home, not in the community, not in the feed, not in notifications, not by link
  await page.getByRole("link", { name: "Sharma Family" }).click();
  await switchTo(page, "Neha Verma");
  await expect(page.getByTestId("event-card").filter({ hasText: "Neha's Surprise Birthday" })).toHaveCount(0);
  await tab(page, "Notifications").click();
  await expect(page.getByTestId("notice").filter({ hasText: /Surprise|Neha's Surprise/ })).toHaveCount(0);
  await tab(page, "Communities").click();
  await page.getByTestId("community-link").filter({ hasText: "Sharma Family" }).first().click();
  await expect(page.getByTestId("event-card").filter({ hasText: "Neha's Surprise Birthday" })).toHaveCount(0);
  await expect(page.getByTestId("feed")).not.toContainText("Neha's Surprise Birthday");
  await go(page, url);
  await expect(page.getByTestId("private-wall")).toBeVisible();
  await expect(page.getByText("A laptop for my studies")).toHaveCount(0);

  // Priya reveals it → Neha is told and sees the surprise card
  await go(page, "/home/");
  await switchTo(page, "Priya Sharma");
  await go(page, url);
  await page.getByRole("button", { name: /Reveal the surprise/ }).click();
  await expect(page.getByRole("status").filter({ hasText: "Revealed" })).toBeVisible();
  await page.getByRole("link", { name: "Sharma Family" }).click();
  await switchTo(page, "Neha Verma");
  await tab(page, "Notifications").click();
  const notice = page.getByTestId("notice").filter({ hasText: "🎁 Surprise! Your family planned Neha's Surprise Birthday" });
  await expect(notice).toBeVisible();
  await notice.getByRole("link").click();
  await expect(page.getByTestId("surprise-reveal-card")).toContainText("Surprise, Neha!");
});

test("you can't plan a surprise for yourself, and the switch only shows once someone is chosen", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.goto("/celebrate/birthday/?community=sharma-family");
  await expect(page.getByTestId("surprise-toggle")).toHaveCount(0);
  await page.getByLabel("Who is it for?").selectOption({ label: "Me (Priya Sharma)" });
  await expect(page.getByTestId("surprise-toggle")).toHaveCount(0);
  await page.getByLabel("Who is it for?").selectOption({ label: "Amit Sharma" });
  await expect(page.getByTestId("surprise-toggle")).toBeVisible();
});

test("Wish Box: add, remove, blocked payment details, seen by the community only", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await tab(page, "Profile").click();
  const box = page.getByTestId("my-wishbox");
  await expect(box.getByTestId("wishbox-item")).toHaveCount(2);
  await box.getByLabel("A dream of mine").fill("Kathak classes");
  await box.getByLabel("Occasion").selectOption("any");
  await box.getByRole("button", { name: "Add" }).click();
  await expect(box.getByTestId("wishbox-item").filter({ hasText: "Kathak classes" })).toBeVisible();
  await box.getByLabel("A dream of mine").fill("Send money to neha@okaxis");
  await box.getByRole("button", { name: "Add" }).click();
  await expect(box.getByRole("alert")).toContainText(blockedMsg);
  await box.getByRole("button", { name: "Remove Kathak classes" }).click();
  await expect(box.getByTestId("wishbox-item")).toHaveCount(2);

  // Priya (same community) sees Neha's Wish Box on the members page
  await switchTo(page, "Priya Sharma");
  await page.goto("/community/members/?id=sharma-family");
  const neha = page.getByTestId("member").filter({ hasText: "Neha Verma" });
  await neha.getByRole("button", { name: /Wish Box/ }).click();
  await expect(neha.getByTestId("their-wishbox")).toContainText("A laptop for my studies");
});

test("payment details are blocked everywhere people type", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  // celebration dream: warned while typing, and not created
  await page.goto("/celebrate/wedding/?community=sharma-family");
  await page.getByLabel("Celebration name").fill("Test Wedding");
  await page.getByLabel("Date").fill(future());
  await page.getByLabel("Dream wish").fill("Please send to UPI riya@ybl");
  await expect(page.getByTestId("payment-warning")).toContainText(blockedMsg);
  await page.getByLabel("Estimated budget").fill("10000");
  await page.getByRole("button", { name: /Create wedding dream/ }).click();
  await expect(page).toHaveURL(/\/celebrate\/wedding\//);

  // contribution message
  await go(page, "/home/");
  await page.getByTestId("event-card").filter({ hasText: "Anjali's Wedding" }).first().click();
  await page.getByRole("button", { name: "Record a contribution" }).click();
  await page.getByLabel("Amount you gave (₹)").fill("1000");
  await page.getByLabel("Message (optional)").fill("GPay 9876543210 pe bhejo");
  await expect(page.getByTestId("payment-warning")).toBeVisible();
  await page.getByRole("button", { name: "Record contribution" }).click();
  await expect(page.getByRole("alert").filter({ hasText: blockedMsg }).first()).toBeVisible();
  // an email address is fine
  await page.getByLabel("Message (optional)").fill("Blessings! Mail me at priya@gmail.com");
  await expect(page.getByTestId("payment-warning")).toHaveCount(0);
  await page.getByRole("button", { name: "Record contribution" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Recorded" })).toBeVisible();

  // wish link
  await page.getByRole("button", { name: "+ Add a wish" }).click();
  await page.getByLabel("Wish", { exact: true }).fill("Photos");
  await page.getByLabel("Estimated cost (₹)").fill("1000");
  await page.getByLabel(/^Link/).fill("https://paypal.me/someone");
  await page.getByRole("button", { name: "Add wish" }).click();
  await expect(page.getByRole("alert").filter({ hasText: blockedMsg })).toBeVisible();

  // trust note on the celebration page
  await expect(page.getByTestId("trust-note")).toContainText("DILO कभी पैसे नहीं माँगता");

  // profile intro
  await go(page, "/profile/");
  await page.getByRole("button", { name: "Edit profile" }).click();
  await page.getByLabel("Short intro (optional)").fill("Bank a/c 123456789012 IFSC SBIN0001234");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: blockedMsg })).toBeVisible();

  // community description
  await page.goto("/communities/new/");
  await page.getByLabel("Community name").fill("Test Group");
  await page.getByLabel(/Description/).fill("Collect at razorpay.me/@group");
  await page.getByRole("button", { name: "Create community" }).click();
  await expect(page.getByRole("alert").filter({ hasText: blockedMsg })).toBeVisible();
});

test("the invite page says DILO never asks for money", async ({ page }) => {
  await page.goto("/join/?code=SHARMA7Q");
  await expect(page.getByTestId("trust-note")).toContainText("DILO never asks for money");
});
