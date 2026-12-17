import { expect, test, type Page } from "@playwright/test";

// Special Delivery (17 Dec 2026): a baby-shower parcel. Tracking timeline, a checkpoint per function, the
// address, a note and "Confirm you'll be there" with a DELIVERED stamp only after a real save. No gender, ever.

async function openSample(page: Page) {
  await page.goto("/studio/view/?template=baby-delivery");
  await expect(page.locator("[data-cover=parcel]")).toBeVisible();
  await expect(page.getByTestId("inv-names")).toContainText("Neha & Vikram");
  await expect(page.getByTestId("dl-to")).toHaveText("Our Family & Friends");
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("pp-book")).toBeVisible();
}
const kind = (page: Page) => page.getByTestId("pp-page").getAttribute("data-kind");

test("opens the parcel and walks every page: tracking, 2 checkpoints, address, note, RSVP", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openSample(page);
  expect(await kind(page)).toBe("tracking");
  await expect(page.getByTestId("pp-dot")).toHaveCount(6);
  await expect(page.getByTestId("dl-order")).toHaveText(/^DW-\d{6}-\d{2}$/);
  const steps = page.getByTestId("dl-step");
  await expect(steps).toHaveCount(5);
  await expect(steps.nth(2)).toHaveAttribute("data-state", "now");
  await expect(steps.nth(2)).toContainText("18 April 2027");
  await expect(page.getByTestId("dl-due")).toHaveText("Expected June 2027");

  for (const name of ["Godh Bharai rasam", "Lunch"]) {
    await page.getByTestId("pp-next").click();
    await expect(page.getByTestId("dl-stop-name")).toHaveText(name);
  }
  await page.getByTestId("pp-next").click();
  expect(await kind(page)).toBe("address");
  await expect(page.getByTestId("pp-venue")).toContainText("Kulkarni Niwas");
  await expect(page.getByTestId("pp-directions")).toHaveAttribute("href", /google\.com\/maps/);

  const box = (await page.getByTestId("pp-book").boundingBox())!; // swipe back
  await page.mouse.move(box.x + 40, box.y + 200); await page.mouse.down();
  await page.mouse.move(box.x + 220, box.y + 200); await page.mouse.up();
  await expect(page.getByTestId("dl-stop-name")).toHaveText("Lunch");
  await page.getByTestId("pp-book").press("ArrowRight");
  await page.getByTestId("pp-book").press("ArrowRight");
  expect(await kind(page)).toBe("note");
  await expect(page.getByTestId("pp-message")).toContainText("Our family is growing");
  await page.getByTestId("pp-to-rsvp").click();
  expect(await kind(page)).toBe("rsvp");
  expect(errors).toEqual([]);
});

test("never guesses a gender anywhere in the design", async ({ page }) => {
  await page.goto("/studio/view/?template=baby-delivery");
  await page.getByTestId("inv-skip").click();
  const n = await page.getByTestId("pp-dot").count();
  let text = "";
  for (let i = 0; i < n; i++) { await page.getByTestId("pp-dot").nth(i).click(); text += await page.getByTestId("pp-page").innerText(); }
  expect(text).not.toMatch(/\b(it'?s a (boy|girl)|baby (boy|girl)|boy or girl\?|beta|beti)\b|लड़का|लड़की|बेटा|बेटी/i);
});

test("preview RSVP never pretends to send; no DELIVERED stamp", async ({ page }) => {
  await openSample(page);
  await page.getByTestId("pp-dot").last().click();
  await page.getByTestId("pp-rsvp-yes").click();
  await page.getByTestId("inv-rsvp-name").fill("Meera");
  await page.getByTestId("inv-rsvp-send").click();
  await expect(page.getByTestId("inv-rsvp-status")).toContainText("preview");
  await expect(page.getByTestId("dl-delivered")).toHaveCount(0);
});

test("published link: due month from the editor; reply reaches the family and only then shows DELIVERED", async ({ page, context }) => {
  await page.goto("/studio/");
  await page.getByRole("radio", { name: /Baby Shower/ }).click();
  await page.getByTestId("use-baby-delivery").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page.getByTestId("builder-opening")).toHaveCount(0); // the parcel has its own opening
  await page.getByTestId("builder-due").fill("July 2027");
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/);
  const url = (await page.getByTestId("share-url").textContent())!;
  await page.getByTestId("share-close").click();

  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("dl-due")).toHaveText("Expected July 2027");
  await guest.getByTestId("pp-dot").last().click();
  await guest.getByTestId("pp-rsvp-yes").click();
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("write your name");
  await expect(guest.getByTestId("dl-delivered")).toHaveCount(0);
  await guest.getByTestId("inv-rsvp-name").fill("Meera Iyer");
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  await expect(guest.getByTestId("dl-delivered")).toBeVisible();
  const saved = await guest.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("dilo-invite-rsvps:")).map((k) => localStorage.getItem(k)).join(""));
  expect(saved).toContain("Meera Iyer");
});

test("other baby designs don't show the Due month field", async ({ page }) => {
  await page.goto("/studio/");
  await page.getByRole("radio", { name: /Baby Shower/ }).click();
  await page.getByTestId("use-cloud-nine").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page.getByTestId("builder-due")).toHaveCount(0);
});

test("reduced motion: opens at once and pages change without the slide", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page);
  await page.getByTestId("pp-next").click();
  expect(await page.getByTestId("pp-page").evaluate((el) => getComputedStyle(el).animationName)).toBe("dl-fade");
});

for (const width of [360, 375, 390, 412]) {
  test(`fits a ${width}px phone on every page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/studio/view/?template=baby-delivery");
    let over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, "cover").toBeLessThanOrEqual(0);
    await page.getByTestId("inv-skip").click();
    const n = await page.getByTestId("pp-dot").count();
    for (let i = 0; i < n; i++) {
      await page.getByTestId("pp-dot").nth(i).click();
      over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `page ${i}`).toBeLessThanOrEqual(0);
    }
  });
}
