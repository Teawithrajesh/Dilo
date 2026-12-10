import { expect, test, type Page } from "@playwright/test";

// Guest Pass · मेहमान पास (demo): each family gets its own link with their name, only their functions and their seats.

async function publishRoyal(page: Page) {
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("guest-pass")).toBeVisible();
}

/** Adds a family invited only to the Reception, with 3 seats. Returns their personal link. */
async function addSharma(page: Page) {
  await page.getByTestId("pass-name").fill("Sharma family");
  await page.getByRole("button", { name: "One seat more" }).click(); // 2 → 3
  await expect(page.getByTestId("pass-seats")).toHaveText("3");
  const fns = page.getByTestId("guest-pass").locator("label", { has: page.getByTestId("pass-fn") });
  for (const n of ["Haldi", "Mehndi", "Sangeet", "Baraat & Pheras"]) await fns.filter({ hasText: n }).click();
  await page.getByTestId("pass-add").click();
  await expect(page.getByTestId("pass-msg")).toContainText("Added Sharma family");
  const item = page.getByTestId("pass-item").filter({ hasText: "Sharma family" });
  await expect(item).toContainText("3 seats · Reception");
  await expect(item.getByTestId("pass-status")).toHaveText("Not opened");
  await expect(item.getByTestId("pass-wa")).toHaveAttribute("href", /wa\.me\/\?text=Namaste%20Sharma%20family.*%26g%3Dsharmafamily-/);
  return (await item.getByTestId("pass-open").getAttribute("href"))!;
}

test("a family's link shows their name, only their functions, and caps the RSVP at their seats", async ({ page, context }) => {
  await publishRoyal(page);
  const link = await addSharma(page);
  expect(link).toMatch(/^\/i\/\?s=riya-kabir-[a-z0-9]+&g=sharmafamily-[a-z2-9]{8}$/);
  await page.getByTestId("share-close").click();

  const guest = await context.newPage();
  await guest.goto(link);
  await expect(guest.getByTestId("inv-for-cover")).toContainText("Sharma family, आप आमंत्रित हैं");
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("inv-for")).toContainText("Welcome, Sharma family");
  await expect(guest.getByTestId("inv-for")).toContainText("3 seats reserved for you · 1 function");
  await expect(guest.getByTestId("inv-event")).toHaveCount(1);
  await expect(guest.getByTestId("inv-events")).toContainText("Reception");
  await expect(guest.getByTestId("inv-events")).not.toContainText("Haldi");

  const rsvp = guest.getByTestId("inv-rsvp");
  await rsvp.getByRole("button", { name: /Attending/ }).click();
  await expect(rsvp.getByTestId("inv-seats")).toContainText("up to 3");
  const more = rsvp.getByRole("button", { name: "One more guest" });
  await more.click(); await more.click();
  await expect(rsvp.getByTestId("inv-guests")).toHaveText("3");
  await expect(more).toBeDisabled();
  await expect(rsvp.getByTestId("inv-rsvp-name")).toHaveValue("Sharma family");
  await rsvp.getByTestId("inv-rsvp-send").click();
  await expect(rsvp.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");

  // The host sees it opened and replied.
  await page.getByTestId("builder-share").click();
  const item = page.getByTestId("pass-item").filter({ hasText: "Sharma family" });
  await expect(item.getByTestId("pass-status")).toHaveText("Replied: coming (3)");
  await expect(page.getByTestId("pass-summary")).toHaveText("1 family · 1 opened · 1 replied");
});

test("the general link still shows every function; a switched-off or made-up pass shows nothing", async ({ page, context }) => {
  await publishRoyal(page);
  const link = await addSharma(page);
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/); // filled in after the panel opens
  const general = (await page.getByTestId("share-url").textContent())!;
  const guest = await context.newPage();
  await guest.goto(general);
  await guest.getByTestId("inv-skip").click();
  await expect(guest.getByTestId("inv-event")).toHaveCount(5);
  await expect(guest.getByTestId("inv-for")).toHaveCount(0);

  await page.getByTestId("pass-item").getByTestId("pass-toggle").click();
  await expect(page.getByTestId("pass-item").getByTestId("pass-status")).toHaveText("Link off");
  await guest.goto(link);
  await expect(guest.getByTestId("public-missing")).toContainText("personal link isn't active");
  await expect(guest.getByTestId("invitation")).toHaveCount(0);

  await guest.goto(link.replace(/-[a-z2-9]{8}$/, "-aaaaaaaa"));
  await expect(guest.getByTestId("public-missing")).toContainText("personal link isn't active");
});

test("many families can be added at once, and removed", async ({ page }) => {
  await publishRoyal(page);
  await page.getByText("Add many at once").click();
  await page.getByTestId("pass-bulk").fill("Verma family\n\nGupta ji\nKhan family\n");
  await page.getByTestId("pass-bulk-add").click();
  await expect(page.getByTestId("pass-item")).toHaveCount(3);
  await expect(page.getByTestId("pass-item").first()).toContainText("2 seats · All functions");
  await page.getByTestId("pass-item").filter({ hasText: "Gupta ji" }).getByTestId("pass-remove").click();
  await page.getByTestId("pass-remove-ok").click();
  await expect(page.getByTestId("pass-item")).toHaveCount(2);
  await page.reload();
  await page.getByTestId("builder-share").click();
  await expect(page.getByTestId("pass-item")).toHaveCount(2);
});

test("Basic has no Guest Pass, and an old pass link stops working on Basic", async ({ page, context }) => {
  await publishRoyal(page);
  const link = await addSharma(page);
  await page.getByTestId("share-close").click();
  await page.getByTestId("pkg-basic").click();
  await page.getByTestId("builder-share").click();
  await expect(page.getByTestId("pass-locked")).toBeVisible();
  const guest = await context.newPage();
  await guest.goto(link);
  await expect(guest.getByTestId("public-missing")).toBeVisible();
});
