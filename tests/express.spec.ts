import { expect, test, type Page } from "@playwright/test";

// Shaadi Express (17 Dec 2026): the wedding as a train journey. A ticket, one station per function,
// the route, the destination and "Confirm your berth" (RSVP) with a CNF stamp only after a real save.

async function openSample(page: Page) {
  await page.goto("/studio/view/?template=wedding-express");
  await expect(page.locator("[data-cover=train]")).toBeVisible();
  await expect(page.getByTestId("inv-names")).toContainText("Riya");
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("pp-book")).toBeVisible();
}
const kind = (page: Page) => page.getByTestId("pp-page").getAttribute("data-kind");

test("boards the train and walks every page: ticket, 5 stations, route, destination, final, RSVP", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openSample(page);
  expect(await kind(page)).toBe("ticket");
  await expect(page.getByTestId("pp-dot")).toHaveCount(10);
  await expect(page.getByTestId("tx-passenger")).toHaveText("Family & Friends");
  await expect(page.getByTestId("tx-pnr")).toHaveText(/^\d{10}$/);
  await expect(page.getByTestId("tx-ticket")).toContainText("not a railway ticket");

  const stations = ["Haldi Junction", "Mehendi Nagar", "Sangeet Central", "Wedding Junction", "Reception Terminal"];
  for (const [i, s] of stations.entries()) {
    await page.getByTestId("pp-next").click();
    await expect(page.getByTestId("tx-station-name")).toHaveAttribute("aria-label", s);
    await expect(page.getByTestId("tx-platform")).toHaveText(`Platform ${i + 1}`);
  }
  await expect(page.getByTestId("pp-page")).toContainText("रिसेप्शन टर्मिनल");

  await page.getByTestId("pp-next").click();
  expect(await kind(page)).toBe("route");
  await expect(page.getByTestId("tx-route-stop")).toHaveCount(5);
  await page.getByTestId("tx-route-stop").nth(2).click(); // jump to a station from the route
  await expect(page.getByTestId("tx-station-name")).toHaveAttribute("aria-label", "Sangeet Central");

  await page.getByTestId("pp-dot").nth(7).click();
  await expect(page.getByTestId("pp-venue")).toContainText("Rambagh Gardens");
  await expect(page.getByTestId("pp-directions")).toHaveAttribute("href", /google\.com\/maps/);

  // Swipe back, arrow keys forward.
  const box = (await page.getByTestId("pp-book").boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 200); await page.mouse.down();
  await page.mouse.move(box.x + 220, box.y + 200); await page.mouse.up();
  expect(await kind(page)).toBe("route");
  await page.getByTestId("pp-book").press("ArrowRight");
  await page.getByTestId("pp-book").press("ArrowRight");
  expect(await kind(page)).toBe("final");
  await page.getByTestId("pp-to-rsvp").click();
  expect(await kind(page)).toBe("rsvp");
  expect(errors).toEqual([]);
});

test("ticket downloads as a PNG", async ({ page }) => {
  await openSample(page);
  const dl = page.waitForEvent("download");
  await page.getByTestId("pp-download").click();
  expect((await dl).suggestedFilename()).toMatch(/shaadi-express\.png$/);
  await expect(page.getByTestId("pp-download-status")).toHaveText("Saved as a picture.");
});

test("preview RSVP never pretends to send; no CNF stamp", async ({ page }) => {
  await openSample(page);
  await page.getByTestId("pp-dot").last().click();
  await page.getByTestId("pp-rsvp-yes").click();
  await page.getByTestId("inv-rsvp-name").fill("Meera");
  await page.getByTestId("inv-rsvp-send").click();
  await expect(page.getByTestId("inv-rsvp-status")).toContainText("preview");
  await expect(page.getByTestId("tx-cnf")).toHaveCount(0);
});

test("published link: RSVP reaches the family and only then shows CNF", async ({ page, context }) => {
  await page.goto("/studio/");
  await page.getByTestId("use-wedding-express").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page.getByTestId("builder-opening")).toHaveCount(0); // the train has its own opening
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/);
  const url = (await page.getByTestId("share-url").textContent())!;
  await page.getByTestId("share-close").click();

  const guest = await context.newPage();
  await guest.goto(url);
  await guest.getByTestId("inv-skip").click();
  await guest.getByTestId("pp-dot").last().click();
  await guest.getByTestId("pp-rsvp-yes").click();
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("write your name");
  await expect(guest.getByTestId("tx-cnf")).toHaveCount(0);
  await guest.getByTestId("inv-rsvp-name").fill("Meera Iyer");
  await guest.getByTestId("inv-which").first().check();
  await guest.getByTestId("inv-rsvp-send").click();
  await expect(guest.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  await expect(guest.getByTestId("tx-cnf")).toBeVisible();
  const saved = await guest.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("dilo-invite-rsvps:")).map((k) => localStorage.getItem(k)).join(""));
  expect(saved).toContain("Meera Iyer");
});

test("reduced motion: opens at once and pages change without the slide", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSample(page);
  await page.getByTestId("pp-next").click();
  expect(await page.getByTestId("pp-page").evaluate((el) => getComputedStyle(el).animationName)).toBe("tx-fade");
});

for (const width of [360, 375, 390, 412]) {
  test(`fits a ${width}px phone on every page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/studio/view/?template=wedding-express");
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
