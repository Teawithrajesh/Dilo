import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { CREATE_LINKS } from "../lib/features";

// Bottom tabs (founder, 26 Dec 2026: "नीचे के tabs बदलो"): Home · परिवार · बनाएँ · Alerts · Profile.
const nav = (page: Page) => page.getByRole("navigation", { name: "App" });
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}

test("five tabs in the new order, each opens its page; Daily is still one tap away on Home", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await expect(nav(page).getByRole("link")).toHaveText(["Home", "परिवार", "बनाएँ", /Alerts$/, "Profile"]);
  await expect(nav(page).getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");

  await nav(page).getByRole("link", { name: "बनाएँ" }).click();
  await expect(page).toHaveURL(/\/create\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("बनाएँ");
  await expect(nav(page).getByRole("link", { name: "बनाएँ" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("DEMO DATA · Prototype only, nothing is saved")).toBeVisible();

  // a group page belongs to the परिवार tab
  await nav(page).getByRole("link", { name: "परिवार" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("परिवार");
  await page.getByTestId("community-link").first().click();
  await expect(page).toHaveURL(/\/community\/\?id=/);
  await expect(nav(page).getByRole("link", { name: "परिवार" })).toHaveAttribute("aria-current", "page");

  await nav(page).getByRole("link", { name: /Alerts$/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Alerts");

  await nav(page).getByRole("link", { name: "Home" }).click();
  await page.getByTestId("more-daily").click();
  await expect(page).toHaveURL(/\/daily\/$/);
  await expect(page.getByTestId("daily-hero")).toBeVisible();
});

test("बनाएँ: every card opens a real page; the diary says Soon and is not a link", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.goto("/create/");
  await expect(page.getByTestId("page-help")).toContainText("कुछ भी नया बनाना हो");
  for (const c of CREATE_LINKS) {
    const card = page.getByTestId(`create-${c.id}`);
    await expect(card).toContainText(c.hi);
    await expect(card).toHaveAttribute("href", c.href);
    const r = await page.request.get(c.href.split("#")[0]);
    expect(r.status(), c.href).toBe(200);
  }
  await expect(page.getByTestId("create-diary")).toContainText("जल्द · Soon");
  await expect(page.getByTestId("create-diary").locator("a")).toHaveCount(0);

  await page.getByTestId("create-invite").click();
  await expect(page).toHaveURL(/\/invitations\/#designs$/);
  await page.goto("/create/");
  await page.getByTestId("create-group").click();
  await expect(page).toHaveURL(/\/communities\/new\/$/);
});

test("बनाएँ page and tabs: 44 px targets, no side-scroll, no accessibility problems", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.goto("/create/");
  await expect(page.getByTestId("create-list")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const small = await page.locator("main a, main button, nav a").evaluateAll((els) => els.filter((e) => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44);
  }).map((e) => e.textContent?.trim()));
  expect(small).toEqual([]);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
