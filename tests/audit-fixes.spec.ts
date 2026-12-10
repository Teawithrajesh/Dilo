import { expect, test } from "@playwright/test";

// Fixes from the site audit (10 Dec 2026).

test("the chosen occasion and community stay chosen after Preview and Back", async ({ page }) => {
  await page.goto("/studio/");
  await page.getByTestId("com-sikh").click();
  await page.locator("a", { hasText: "Preview" }).first().click();
  await expect(page.getByTestId("invitation")).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("com-sikh")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("radio", { name: /Birthday/ }).click();
  await page.reload();
  await expect(page.getByRole("radio", { name: /Birthday/ })).toHaveAttribute("aria-checked", "true");
});

test("My invitations shows which are published; deleting one takes its link down after a clear warning", async ({ page, context }) => {
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=/); // filled in after the panel opens
  const url = (await page.getByTestId("share-url").textContent())!;
  await page.goto("/studio/");
  await expect(page.getByTestId("studio-draft-state")).toContainText("Published · link is live");
  let warning = "";
  page.once("dialog", (d) => { warning = d.message(); d.dismiss(); });
  await page.getByTestId("studio-draft").getByRole("button", { name: "Delete" }).click();
  expect(warning).toContain("shared link will stop working");
  await expect(page.getByTestId("studio-draft")).toHaveCount(1); // cancelled: nothing deleted
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("studio-draft").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByTestId("studio-draft")).toHaveCount(0);
  const guest = await context.newPage();
  await guest.goto(url);
  await expect(guest.getByTestId("public-missing")).toBeVisible();
});

test("very long names get a smaller cover font and stay clear of the palace monogram", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await page.getByLabel("Bride's name · दुल्हन").fill("Venkata Lakshmi Narasimha");
  await page.getByLabel(/Groom's name/).fill("Siddharthbhai Chandrashekhar");
  await page.getByTestId("builder-preview-link").click();
  const names = page.locator(".inv-cover-names");
  await expect(names).toHaveAttribute("data-long", "true");
  await page.waitForTimeout(1500); // entrance animation
  const gap = await page.evaluate(() => {
    const n = document.querySelector(".inv-cover-names")!.getBoundingClientRect();
    const m = document.querySelector(".inv-mono")!.getBoundingClientRect();
    return m.top - n.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
});
