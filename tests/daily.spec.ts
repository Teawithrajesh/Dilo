import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { suggest, type StyleCard } from "../lib/style/rules";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
async function fillCard(page: Page) {
  const f = page.getByTestId("style-card-form");
  await f.getByRole("button", { name: "Women's styles" }).click();
  await f.getByRole("button", { name: "Wheatish" }).click();
  await f.getByRole("button", { name: /^Warm/ }).click();
  await f.getByRole("button", { name: "Medium" }).click();
  await f.getByRole("button", { name: "Balanced" }).click();
  await f.getByRole("button", { name: "Indian wear" }).click();
  await f.getByRole("button", { name: "Save my style card" }).click();
}

test("Daily tab: slogan, tiles (live + coming soon) and a nudge to set up the style card", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await tab(page, "Daily").click();
  await expect(page).toHaveURL(/\/daily\/$/);
  await expect(page.getByTestId("daily-hero")).toContainText("हर दिन, आपके साथ");
  await expect(page.getByTestId("daily-hero")).toContainText("DILO Daily — Har din, aapke saath");
  await expect(page.getByTestId("tile-style")).toHaveAttribute("data-status", "live");
  for (const id of ["calendar", "places", "reviews", "diet"]) {
    await expect(page.getByTestId(`tile-${id}`)).toHaveAttribute("data-status", "soon");
    await expect(page.getByTestId(`tile-${id}`)).toContainText("Coming soon");
  }
  await expect(page.getByTestId("daily-next")).toBeVisible();
  await page.getByTestId("daily-style-cta").click();
  await expect(page).toHaveURL(/\/daily\/style\/$/);
  await expect(page.getByTestId("style-card-form")).toBeVisible();
});

test("style card → occasion looks with colours, shoes and accessories; another option; save to My Looks", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await page.goto("/daily/style/");
  await page.getByTestId("style-card-form").getByRole("button", { name: "Save my style card" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "every section" })).toBeVisible();
  await fillCard(page);
  await expect(page.getByRole("status").filter({ hasText: "Style card saved" })).toBeVisible();

  const card: StyleCard = { wear: "women", tone: "wheatish", undertone: "warm", height: "medium", build: "balanced", pref: "indian" };
  const look = page.getByTestId("look-card");
  await expect(page.getByTestId("look-outfit")).toHaveText(suggest(card, "wedding", 0).outfit);
  await expect(look).toContainText("Shoes:");
  await expect(look).toContainText("Accessories:");
  await expect(look).toContainText("gold jewellery suits it best");

  await page.getByRole("button", { name: "🔁 Another option" }).click();
  await expect(page.getByTestId("look-outfit")).toHaveText(suggest(card, "wedding", 1).outfit);

  await page.getByRole("button", { name: "💛 Haldi" }).click();
  await expect(page.getByTestId("look-outfit")).toContainText("yellow");

  await page.getByRole("button", { name: "❤️ Save look" }).click();
  await expect(page.getByTestId("saved-look")).toHaveCount(1);
  await page.getByRole("button", { name: "❤️ Save look" }).click();
  await expect(page.getByRole("status").filter({ hasText: "already saved" })).toBeVisible();
  await page.getByTestId("saved-look").getByRole("button", { name: /Remove/ }).click();
  await expect(page.getByTestId("saved-look")).toHaveCount(0);

  // the Daily page now shows today's look
  await tab(page, "Daily").click();
  await expect(page.getByTestId("look-card")).toBeVisible();

  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});

test("rules: cool undertone gets silver and cool colours; men get men's outfits; 'both' alternates Indian and Western", () => {
  const cool: StyleCard = { wear: "men", tone: "fair", undertone: "cool", height: "tall", build: "lean", pref: "both" };
  const a = suggest(cool, "wedding", 0), b = suggest(cool, "wedding", 1);
  expect(a.why).toContain("silver");
  expect(a.colours[0].name).toBe("navy blue");
  expect(a.style).toBe("indian");
  expect(b.style).toBe("western");
  expect(a.outfit).toMatch(/sherwani|kurta/);
  expect(a.tips[0]).toContain("Long kurtas");
});

test("Daily page: no side-scroll, 44 px targets, five bottom tabs", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.goto("/daily/");
  await expect(page.getByRole("navigation", { name: "App" }).getByRole("link")).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const small = await page.locator("main a, main button, nav a").evaluateAll((els) =>
    els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).map((e) => e.textContent?.trim()),
  );
  expect(small).toEqual([]);
});
