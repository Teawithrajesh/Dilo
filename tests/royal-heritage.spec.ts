import { expect, test, type Page } from "@playwright/test";

// Royal Heritage (palace opening, couple, countdown, gallery) and the customer dashboard:
// packages, autosave, publish to a permanent link, versions/restore, RSVP replies, QR, language, colours, device preview.

async function newRoyal(page: Page) {
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
}
async function showPreview(page: Page) {
  const tab = page.getByRole("tab", { name: /Live preview/ });
  if (await tab.isVisible()) await tab.click();
}

test("Royal Heritage opens through palace doors with a monogram, then shows every section", async ({ page }) => {
  await page.goto("/studio/view/?template=royal-heritage");
  const cover = page.getByTestId("inv-cover");
  await expect(cover).toHaveAttribute("data-cover", "palace");
  await expect(page.locator(".inv-mono text")).toHaveText("RK");
  await page.getByTestId("inv-open").click();
  await expect(cover).toHaveClass(/is-open/);
  await expect(page.getByTestId("inv-couple")).toContainText("Daughter of Mrs. Sunita & Mr. Rajesh Mehta");
  await expect(page.getByTestId("inv-countdown-sec").getByTestId("inv-countdown")).toBeVisible();
  await expect(page.getByTestId("inv-gallery-item")).toHaveCount(4);
  await expect(page.getByTestId("inv-family")).toBeVisible();
  await expect(page.getByTestId("inv-rsvp")).toBeVisible();
});

test("the opening can be skipped, and with reduced motion nothing blocks the invitation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/studio/view/?template=royal-heritage");
  await page.getByTestId("inv-skip").click();
  await expect(page.getByTestId("inv-cover")).toBeHidden();
  await expect(page.getByTestId("inv-names")).toBeVisible();
  await expect(page.getByTestId("inv-music")).toBeVisible(); // music only after a tap, never automatic
});

test("autosave keeps changes after a reload", async ({ page }) => {
  await newRoyal(page);
  await page.getByLabel("Bride's name · दुल्हन").fill("Anaya");
  await expect(page.getByTestId("builder-saved")).toContainText("Saved on this phone");
  await page.reload();
  await expect(page.getByLabel("Bride's name · दुल्हन")).toHaveValue("Anaya");
});

test("packages: Basic locks photos, extra functions and family; Premium unlocks them", async ({ page }) => {
  await newRoyal(page);
  await page.getByTestId("pkg-basic").click();
  await expect(page.getByTestId("builder-locked").first()).toBeVisible();
  await expect(page.getByTestId("builder-events-locked")).toBeVisible();
  await expect(page.getByTestId("builder-music")).toBeDisabled();
  await page.getByTestId("pkg-premium").click();
  await expect(page.getByTestId("builder-locked")).toHaveCount(0);
  await expect(page.getByTestId("builder-story-add")).toBeEnabled();
});

test("publish: one permanent link; drafts stay private until published; versions can be restored", async ({ page, context }) => {
  await newRoyal(page);
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/); // filled in after the panel opens
  const url = (await page.getByTestId("share-url").textContent())!;
  expect(url).toMatch(/\/i\/\?s=riya-kabir-[a-z0-9]{4}$/);
  await expect(page.getByTestId("share-qr").locator("svg")).toBeVisible();
  await expect(page.getByTestId("share-whatsapp")).toHaveAttribute("href", /wa\.me\/\?text=.*i%2F%3Fs%3Driya-kabir/);
  await page.getByTestId("share-close").click();

  // Change the draft: the public link still shows the published version.
  await page.getByLabel("Bride's name · दुल्हन").fill("Anaya");
  await expect(page.getByTestId("builder-pub-state")).toContainText("Changes not published");
  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("inv-names")).toContainText("Riya");

  // Publish the change: same link, new version.
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(url);
  await expect(page.getByTestId("share-versions").locator("li")).toHaveCount(2);
  await guest.reload();
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("inv-names")).toContainText("Anaya");

  // Restore version 1.
  await page.getByTestId("share-restore").click();
  await page.getByTestId("share-restore-ok").click();
  await expect(page.getByTestId("share-msg")).toContainText("Version restored");
  await guest.reload();
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("inv-names")).toContainText("Riya");
});

test("Basic: publishing warns what will be left out, and the public page has no RSVP", async ({ page, context }) => {
  await newRoyal(page);
  await page.getByTestId("pkg-basic").click();
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("builder-loss")).toContainText("functions after the first 1");
  await page.getByTestId("builder-loss-ok").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/); // filled in after the panel opens
  const url = (await page.getByTestId("share-url").textContent())!;
  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("inv-names")).toBeVisible();
  await expect(guest.getByTestId("inv-rsvp")).toHaveCount(0);
  await expect(guest.getByTestId("inv-family")).toHaveCount(0);
});

test("RSVP on the public link reaches the host's list; sending again updates instead of duplicating", async ({ page, context }) => {
  await newRoyal(page);
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/); // filled in after the panel opens
  const url = (await page.getByTestId("share-url").textContent())!;
  await page.getByTestId("share-close").click();
  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByTestId("inv-skip").click();
  const rsvp = guest.getByTestId("inv-rsvp");
  await rsvp.getByRole("button", { name: /Attending/ }).click();
  await rsvp.getByTestId("inv-rsvp-send").click();
  await expect(rsvp.getByTestId("inv-rsvp-status")).toContainText("write your name");
  await rsvp.getByTestId("inv-rsvp-name").fill("Asha");
  await rsvp.getByTestId("inv-rsvp-send").click();
  await expect(rsvp.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  await rsvp.getByTestId("inv-rsvp-name").fill("Asha Verma");
  await rsvp.getByTestId("inv-rsvp-send").click();
  await page.getByTestId("builder-share").click();
  await expect(page.getByTestId("share-replies").locator("li")).toHaveCount(1);
  await expect(page.getByTestId("share-replies")).toContainText("Asha Verma");
});

test("a link that was never published shows nothing", async ({ page }) => {
  await page.goto("/i/?s=nobody-abcd");
  await expect(page.getByTestId("public-missing")).toBeVisible();
});

test("language, colours and device preview change the live preview", async ({ page }) => {
  await newRoyal(page);
  await page.getByTestId("builder-lang").selectOption("en");
  await page.getByTestId("builder-palette").filter({ hasText: "Midnight" }).click();
  await showPreview(page);
  const prev = page.getByTestId("builder-preview");
  await expect(prev.getByTestId("invitation")).toHaveClass(/inv-pal--midnight-gold/);
  await prev.getByTestId("inv-skip").click();
  await expect(prev.getByTestId("inv-couple")).toContainText("Two hearts, one promise");
  await page.getByTestId("device-desktop").click();
  await expect(page.getByTestId("builder-device")).toHaveAttribute("data-device", "desktop");
});

for (const width of [360, 375, 390, 412]) {
  test(`no sideways scrolling at ${width}px (invitation and dashboard)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/studio/view/?template=royal-heritage");
    await page.getByTestId("inv-skip").click();
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await over()).toBeLessThanOrEqual(0);
    await newRoyal(page);
    expect(await over()).toBeLessThanOrEqual(0);
  });
}

test("Preview ▶ from a scrolled builder opens the invitation at the top, cover first", async ({ page }) => {
  await newRoyal(page);
  await page.mouse.wheel(0, 6000);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(500);
  await page.getByTestId("builder-preview-link").click();
  await expect(page.getByTestId("inv-cover")).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.getByTestId("inv-skip").click();
  await expect(page.getByTestId("inv-names")).toBeInViewport();
});
