import { expect, test } from "@playwright/test";

// /designs/: a real picture of every invitation design (for Google Images), each with a Preview link.
test("designs gallery: every picture loads, no side-scroll, 44 px targets, Preview opens the design", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/designs/");
  await expect(page.getByRole("heading", { level: 1, name: "Every DILO invitation design" })).toBeVisible();
  const imgs = page.locator('[data-testid="design-card"] img');
  expect(await imgs.count()).toBeGreaterThan(20);
  for (const img of await imgs.all()) await img.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  const broken = await imgs.evaluateAll((els) =>
    els.filter((e) => !(e as HTMLImageElement).complete || (e as HTMLImageElement).naturalWidth === 0).map((e) => e.getAttribute("src")),
  );
  expect(broken).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const small = await page.locator("header a, main a, footer a").evaluateAll((els) =>
    els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).map((e) => e.textContent?.trim()),
  );
  expect(small).toEqual([]);
  await page.getByRole("link", { name: "Preview Royal Heritage" }).click();
  await expect(page).toHaveURL(/\/studio\/view\/\?template=royal-heritage/);
  expect(errors).toEqual([]);
});
