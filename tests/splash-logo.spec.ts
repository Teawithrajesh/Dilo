import { expect, test } from "@playwright/test";

test("the splash logo pieces all load and finish in under 3 seconds", async ({ page }) => {
  await page.goto("/");
  const imgs = page.locator('[role=img][aria-label="DILO"] img');
  await expect(imgs).toHaveCount(5);
  expect(await imgs.evaluateAll((els) => els.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
  const longest = await page.evaluate(() =>
    Math.max(...document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith("logo-")).map((a) => {
      const t = a.effect!.getComputedTiming();
      return Number(t.delay) + Number(t.duration);
    })),
  );
  expect(longest).toBeLessThanOrEqual(3000);
});

test("the O can be pressed straight away, even while the logo is still animating", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Enter DILO" }).click({ force: true, timeout: 1000 });
  await expect(page).toHaveURL(/\/welcome\/$/);
});

test("with reduced motion the full logo shows at once (no intro)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const running = await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith("logo-")).length);
  expect(running).toBe(0);
  const opacities = await page.locator('[role=img][aria-label="DILO"] img').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
  expect(opacities.every((o) => o === "1")).toBe(true);
});

test("Minimal Luxe splash: power button with breathing rings, one golden line, a small hint", async ({ page }) => {
  await page.goto("/");
  const o = page.getByRole("link", { name: "Enter DILO" });
  await expect(o.getByTestId("power-button")).toBeVisible();
  await expect(o.getByTestId("o-halo")).toBeAttached();
  await expect(page.getByTestId("splash-tagline")).toHaveText("Connecting Hearts,Creating Happiness");
  const style = await page.getByTestId("splash-tagline").evaluate((el) => { const s = getComputedStyle(el); return { bg: s.backgroundImage, clip: s.backgroundClip || s.webkitBackgroundClip, font: s.fontFamily, italic: s.fontStyle }; });
  expect(style.bg).toContain("linear-gradient");
  expect(style.clip).toBe("text");
  expect(style.font).toContain("Cormorant");
  expect(style.italic).toBe("italic");
  // founder, 22 Dec 2026: no "दबाएँ · Tap to begin" line under the tagline
  await expect(page.getByTestId("press-hint")).toHaveCount(0);
  await expect(page.getByText(/tap to begin/i)).toHaveCount(0);
  await expect(page.getByText("dilowish.com")).toBeVisible();
  // calm: no arrow, no mascot, no extra lines on the splash
  await expect(page.getByTestId("o-arrow")).toHaveCount(0);
  await expect(page.getByTestId("splash-mascot")).toHaveCount(0);
  await expect(page.getByText(/Dream · Share/)).toHaveCount(0);
  await expect(page.getByTestId("splash-dust").locator("span")).toHaveCount(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("pressing ⏻ switches DILO on slowly (ring, light sweep, glow) with DILO's tune, then the app opens", async ({ page }) => {
  // count the notes the tune schedules
  await page.addInitScript(() => {
    const w = window as unknown as { __notes: number };
    w.__notes = 0;
    const orig = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { w.__notes++; return orig.call(this); };
  });
  await page.goto("/");
  await page.waitForTimeout(2900); // logo intro finished
  await page.getByRole("link", { name: "Enter DILO" }).click({ force: true }); // it gently breathes
  await expect(page.locator("html")).toHaveAttribute("data-power", "on");
  const sweeping = await page.evaluate(() => document.getAnimations().some((a) => (a as CSSAnimation).animationName === "power-sweep"));
  expect(sweeping).toBe(true);
  // the tune: a 4-voice pad + 5 bells + 4 sparkles, 3 partials each per bell
  expect(await page.evaluate(() => (window as unknown as { __notes: number }).__notes)).toBe(4 + (5 + 4) * 3);
  // slower now: still on the splash after 1.5 s, then the app opens
  await page.waitForTimeout(1500);
  await expect(page).toHaveURL(/\/$/);
  await expect(page).toHaveURL(/\/welcome\/$/);
  await expect(page.locator("html")).not.toHaveAttribute("data-power", "on");
});

test("with reduced motion: no power-on effect, the app opens straight away", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: "Enter DILO" }).click();
  await expect(page).toHaveURL(/\/welcome\/$/);
  await expect(page.locator("html")).not.toHaveAttribute("data-power", "on");
});
