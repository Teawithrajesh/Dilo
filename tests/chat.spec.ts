import { expect, test, type Page } from "@playwright/test";

// Love Story Chat (17 Dec 2026): the couple "tell" the guest in a chat that plays message by message,
// with date, function and venue cards, ending in a reply card (RSVP). "Can't wait to see you" shows only after a real save.

async function openSample(page: Page, tpl = "wedding-chat") {
  await page.goto(`/studio/view/?template=${tpl}`);
  await expect(page.locator("[data-cover=chat]")).toBeVisible();
}

test("lock screen opens into a chat that types itself; tap advances; Show all and Replay", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openSample(page);
  await expect(page.getByTestId("inv-names")).toContainText("Sara");
  await expect(page.getByTestId("inv-cover")).toContainText("You have a new invitation");
  await page.getByTestId("inv-open").click();

  await expect(page.getByTestId("ch-typing")).toBeVisible();
  await expect(page.getByTestId("ch-status")).toHaveText("typing…");
  await expect(page.getByTestId("ch-msg").first()).toBeVisible();
  const before = await page.getByTestId("ch-msg").count();
  await page.getByTestId("ch-body").click({ position: { x: 20, y: 20 } });
  expect(await page.getByTestId("ch-msg").count()).toBeGreaterThan(before);
  await expect(page.getByTestId("inv-rsvp")).toHaveCount(0); // the reply card waits for the end

  await page.getByTestId("ch-show-all").click();
  await expect(page.getByTestId("ch-status")).toHaveText("online");
  await expect(page.getByTestId("ch-body")).toContainText("We're getting married!");
  await expect(page.getByTestId("ch-date")).toContainText("2027");
  await expect(page.getByTestId("ch-event")).toHaveCount(3);
  await expect(page.getByTestId("pp-venue")).toContainText("The Leela");
  await expect(page.getByTestId("pp-directions")).toHaveAttribute("href", /google\.com\/maps/);
  await expect(page.getByTestId("ch-body")).toContainText('You were added to "Sara ❤ Rohan — Wedding"');
  await expect(page.getByTestId("inv-rsvp")).toBeVisible();

  await page.getByTestId("ch-replay").click();
  await expect(page.getByTestId("inv-rsvp")).toHaveCount(0);
  await expect(page.getByTestId("ch-show-all")).toBeVisible();
  expect(errors).toEqual([]);
});

test("engagement variant says engaged and names the engagement group", async ({ page }) => {
  await openSample(page, "engagement-chat");
  await page.getByTestId("inv-skip").click();
  await expect(page.getByTestId("ch-body")).toContainText("getting engaged");
  await expect(page.getByTestId("ch-body")).toContainText("— Engagement");
  await expect(page.getByTestId("ch-event")).toHaveCount(1);
});

test("preview RSVP never pretends to send; no thank-you line", async ({ page }) => {
  await openSample(page);
  await page.getByTestId("inv-skip").click();
  await page.getByTestId("pp-rsvp-yes").click();
  await page.getByTestId("inv-rsvp-name").fill("Meera");
  await page.getByTestId("inv-rsvp-send").click();
  await expect(page.getByTestId("inv-rsvp-status")).toContainText("preview");
  await expect(page.getByTestId("ch-thanks")).toHaveCount(0);
});

test("published link: reply reaches the family and only then shows the thank-you line", async ({ page, context }) => {
  await page.goto("/studio/");
  await page.getByTestId("use-wedding-chat").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page.getByTestId("builder-opening")).toHaveCount(0); // the chat has its own opening
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/);
  const url = (await page.getByTestId("share-url").textContent())!;
  await page.getByTestId("share-close").click();

  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByTestId("inv-skip").click();
  await guest.getByTestId("pp-rsvp-yes").click();
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("write your name");
  await expect(guest.getByTestId("ch-thanks")).toHaveCount(0);
  await guest.getByTestId("inv-rsvp-name").fill("Meera Iyer");
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  await expect(guest.getByTestId("ch-thanks")).toBeVisible();
  const saved = await guest.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("dilo-invite-rsvps:")).map((k) => localStorage.getItem(k)).join(""));
  expect(saved).toContain("Meera Iyer");
});

test("a family's own link greets them by name in the notification and the chat", async ({ page, context }) => {
  await page.goto("/studio/");
  await page.getByTestId("use-wedding-chat").click();
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("guest-pass")).toBeVisible();
  await page.getByTestId("pass-name").fill("Sharma family");
  await page.getByTestId("pass-add").click();
  const item = page.getByTestId("pass-item").filter({ hasText: "Sharma family" });
  const link = (await item.getByTestId("pass-open").getAttribute("href"))!;
  await page.getByTestId("share-close").click();

  const guest = await context.newPage();
  await guest.goto(link);
  await expect(guest.getByTestId("inv-cover")).toContainText("Sharma family, you have a new invitation");
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("ch-body")).toContainText('Sharma family, you were added to "Sara ❤ Rohan — Wedding"');
});

test("reduced motion: the whole chat shows at once, no typing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page);
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("inv-rsvp")).toBeVisible();
  await expect(page.getByTestId("ch-typing")).toHaveCount(0);
});

for (const width of [360, 375, 390, 412]) {
  test(`fits a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openSample(page);
    let over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, "cover").toBeLessThanOrEqual(0);
    await page.getByTestId("inv-skip").click();
    await expect(page.getByTestId("inv-rsvp")).toBeVisible();
    over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, "chat").toBeLessThanOrEqual(0);
    const body = page.getByTestId("ch-body");
    expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth), "chat body").toBeLessThanOrEqual(0);
  });
}
