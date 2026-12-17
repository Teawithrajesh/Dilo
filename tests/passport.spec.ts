import { expect, test, type Page } from "@playwright/test";

// The Wedding Passport (17 Dec 2026): a passport that opens page by page, a visa stamp per function,
// two boarding passes (download + QR on the published link) and an RSVP stamp shown only after a real save.

async function openSample(page: Page) {
  await page.goto("/studio/view/?template=wedding-passport");
  await expect(page.locator("[data-cover=passport]")).toBeVisible();
  await expect(page.getByTestId("inv-names")).toContainText("Ananya");
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("pp-book")).toBeVisible();
}
const kind = (page: Page) => page.getByTestId("pp-page").getAttribute("data-kind");

test("opens the passport and walks every page with arrows, dots and swipe", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openSample(page);
  expect(await kind(page)).toBe("welcome");
  await expect(page.getByTestId("pp-date")).toContainText("2027");
  await expect(page.getByTestId("pp-dot")).toHaveCount(11); // welcome, identity, 5 visas, destination, tickets, final, rsvp

  await page.getByTestId("pp-next").click();
  expect(await kind(page)).toBe("identity");
  await expect(page.getByTestId("pp-id-a")).toContainText("Ananya");
  await expect(page.getByTestId("pp-id-b")).toContainText("Kabir");

  for (const name of ["Haldi", "Mehendi", "Sangeet Night", "Wedding Ceremony", "Reception"]) {
    await page.getByTestId("pp-next").click();
    await expect(page.getByTestId("pp-visa-name")).toHaveText(name);
    await expect(page.getByTestId("pp-stamp")).toBeVisible();
  }
  await page.getByTestId("pp-next").click();
  await expect(page.getByTestId("pp-venue")).toContainText("Grand Horizon");
  await expect(page.getByTestId("pp-directions")).toHaveAttribute("href", /google\.com\/maps/);

  // Swipe back (pointer drag to the right), then forward with a dot.
  const box = (await page.getByTestId("pp-book").boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 200); await page.mouse.down();
  await page.mouse.move(box.x + 220, box.y + 200); await page.mouse.up();
  await expect(page.getByTestId("pp-visa-name")).toHaveText("Reception");
  await page.getByTestId("pp-dot").nth(8).click();
  expect(await kind(page)).toBe("tickets");
  expect(errors).toEqual([]);
});

test("two boarding passes with names, honest note and a PNG download", async ({ page }) => {
  await openSample(page);
  await page.getByTestId("pp-dot").nth(8).click();
  await expect(page.getByTestId("pp-ticket-a")).toContainText("Ananya");
  await expect(page.getByTestId("pp-ticket-a")).toContainText("LOVE-001");
  await expect(page.getByTestId("pp-ticket-b")).toContainText("Kabir");
  await expect(page.getByTestId("pp-ticket-b")).toContainText("LOVE-002");
  await expect(page.getByTestId("pp-ticket-a")).toContainText("not a travel document");
  await expect(page.getByTestId("pp-qr")).toHaveCount(0); // preview has no public link yet
  const dl = page.waitForEvent("download");
  await page.getByTestId("pp-download").click();
  const file = await dl;
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  await expect(page.getByTestId("pp-download-status")).toHaveText("Saved as a picture.");
});

test("preview RSVP never pretends to send; no approval stamp", async ({ page }) => {
  await openSample(page);
  await page.getByTestId("pp-dot").last().click();
  await page.getByTestId("pp-rsvp-yes").click();
  await page.getByTestId("inv-rsvp-name").fill("Meera");
  await page.getByTestId("inv-rsvp-send").click();
  await expect(page.getByTestId("inv-rsvp-status")).toContainText("preview");
  await expect(page.getByTestId("pp-approved")).toHaveCount(0);
});

test("published link: same URL, QR on the tickets, RSVP reaches the family with an ENTRY APPROVED stamp", async ({ page, context }) => {
  await page.goto("/studio/");
  await page.getByTestId("use-wedding-passport").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page.getByTestId("builder-opening")).toHaveCount(0); // the passport has its own opening
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/);
  const url = (await page.getByTestId("share-url").textContent())!;
  await page.getByTestId("share-close").click();

  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByTestId("inv-skip").click();
  await guest.getByTestId("pp-dot").nth(8).click();
  await expect(guest.getByTestId("pp-qr").first()).toBeVisible();
  await guest.getByTestId("pp-dot").last().click();
  await guest.getByTestId("pp-rsvp-yes").click();
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("write your name");
  await expect(guest.getByTestId("pp-approved")).toHaveCount(0);
  await guest.getByTestId("inv-rsvp-name").fill("Meera Iyer");
  await guest.getByTestId("inv-which").first().check();
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  await expect(guest.getByTestId("pp-approved")).toBeVisible();
  const saved = await guest.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("dilo-invite-rsvps:")).map((k) => localStorage.getItem(k)).join(""));
  expect(saved).toContain("Meera Iyer");
});

test("reduced motion: pages change without the turn animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page);
  await page.getByTestId("pp-next").click();
  const anim = await page.getByTestId("pp-page").evaluate((el) => getComputedStyle(el).animationName);
  expect(anim).toBe("pp-fade");
});

for (const width of [360, 375, 390, 412]) {
  test(`fits a ${width}px phone on every page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openSample(page);
    const n = await page.getByTestId("pp-dot").count();
    for (let i = 0; i < n; i++) {
      await page.getByTestId("pp-dot").nth(i).click();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `page ${i}`).toBeLessThanOrEqual(0);
    }
  });
}
