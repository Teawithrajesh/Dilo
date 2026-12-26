import { devices, expect, test, type Page } from "@playwright/test";

async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
const card = (page: Page) => page.getByTestId("install-card");

test("no install offer from the browser: the card shows simple steps for this phone, and 'समझ गया' hides it", async ({ page }, info) => {
  await signInAs(page, "Priya Sharma");
  await expect(card(page)).toContainText("DILO को phone में install करें");
  await page.getByTestId("install-btn").click();
  const expected = info.project.name === "phone" ? "android" : "desktop";
  await expect(page.getByTestId("install-steps")).toHaveAttribute("data-platform", expected);
  await page.getByTestId("install-btn").click(); // समझ गया
  await expect(card(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
  await expect(card(page)).toHaveCount(0);
});

test("Android Chrome install offer: one tap installs, then the card goes away", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.evaluate(() => {
    const e = new Event("beforeinstallprompt") as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
    e.prompt = () => { (window as unknown as { __prompted: boolean }).__prompted = true; return Promise.resolve(); };
    e.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(e);
  });
  await expect(page.getByTestId("install-btn")).toHaveText("Install करें");
  await page.getByTestId("install-btn").click();
  expect(await page.evaluate(() => (window as unknown as { __prompted?: boolean }).__prompted)).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: "install हो गया" })).toBeVisible();
  await expect(card(page)).toHaveCount(0, { timeout: 5000 });
});

test("'बाद में' hides it for now", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await card(page).getByRole("button", { name: "बाद में" }).click();
  await expect(card(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
  await expect(card(page)).toHaveCount(0);
});

test("already installed (opened from the home screen): no card", async ({ page }) => {
  await page.addInitScript(() => {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q: string) => (q.includes("display-mode: standalone") ? ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList) : mm(q));
  });
  await signInAs(page, "Priya Sharma");
  await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
  await expect(card(page)).toHaveCount(0);
});

test("iPhone: Safari steps (Share → Add to Home Screen)", async ({ browser }) => {
  const ctx = await browser.newContext({ ...devices["iPhone 13"], storageState: "tests/fixtures/tours-seen.json" });
  const page = await ctx.newPage();
  await signInAs(page, "Priya Sharma");
  await page.getByTestId("install-btn").click();
  await expect(page.getByTestId("install-steps")).toHaveAttribute("data-platform", "ios");
  await expect(page.getByTestId("install-steps")).toContainText("Add to Home Screen");
  await ctx.close();
});
