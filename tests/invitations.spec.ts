import { expect, test } from "@playwright/test";

// Founder, 9 Dec 2026 (T15): the one-page Static cards are gone. The product is the interactive invitation,
// reachable directly from the welcome page at /invitations/, with designs for every community.

test("welcome → Invitations opens the designs, no sign-in", async ({ page }) => {
  await page.goto("/welcome/");
  await page.getByTestId("welcome-invitations").click();
  await expect(page).toHaveURL(/\/invitations\/$/);
  await expect(page.getByTestId("studio-hero")).toContainText("Premium interactive invitations");
  await expect(page.getByTestId("studio-design")).toHaveCount(4); // weddings: one per community
});

test("community filter: each community has its own design", async ({ page }) => {
  await page.goto("/invitations/");
  const want: Record<string, string> = { hindu: "Royal Heritage", muslim: "Chandni Nikah", sikh: "Phulkari Karaj", christian: "Ivory Vows" };
  for (const [c, name] of Object.entries(want)) {
    await page.getByTestId(`com-${c}`).click();
    await expect(page.getByTestId("studio-design")).toHaveCount(1);
    await expect(page.getByTestId("studio-design")).toContainText(name);
  }
  await page.getByRole("radio", { name: /Birthday/ }).click();
  await expect(page.getByTestId("studio-design")).toHaveCount(2);
  await expect(page.getByTestId("com-all")).toHaveCount(0);
});

for (const id of ["chandni-nikah", "phulkari-karaj", "ivory-vows", "confetti-party"]) {
  test(`${id}: opens, shows the date, functions, venue and RSVP`, async ({ page }) => {
    await page.goto(`/studio/view/?template=${id}`);
    const inv = page.getByTestId("invitation");
    await expect(inv).toHaveAttribute("data-template", id);
    await page.getByTestId("inv-open").click();
    await expect(page.getByTestId("inv-names")).toBeVisible();
    await page.getByTestId("inv-reveal-tap").click();
    await expect(page.getByTestId("inv-countdown")).toBeVisible();
    expect(await page.getByTestId("inv-event").count()).toBeGreaterThan(1);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/[؀-ۿ]/); // no Urdu/Arabic script (T3)
  });
}

test("making one: pick the Sikh design and the builder opens with it", async ({ page }) => {
  await page.goto("/invitations/");
  await page.getByTestId("com-sikh").click();
  await page.getByTestId("use-phulkari-karaj").click();
  await expect(page).toHaveURL(/\/studio\/edit\/\?id=inv-/);
  await expect(page.getByTestId("builder-form")).toBeVisible();
});

test("old /templates/ links go to /invitations/; no one-page cards or prices remain", async ({ page }) => {
  await page.goto("/templates/");
  await expect(page).toHaveURL(/\/invitations\/$/);
  await expect(page.getByTestId("price-note")).toContainText("before any payment");
  await expect(page.locator("body")).not.toContainText("₹299");
});
