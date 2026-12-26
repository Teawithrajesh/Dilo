import { expect, test, type Page } from "@playwright/test";
import { openFamily } from "./helpers/home";

const go = (page: Page, url: string) => page.evaluate((u) => (window as unknown as { next: { router: { push: (x: string) => void } } }).next.router.push(u), url);
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await openFamily(page);
}
const tab = (page: Page, id: string) => page.getByTestId(`tab-${id}`);
const panel = (page: Page) => page.getByRole("tabpanel");

test("Home: three clean tabs (ननिहाल · ददिहाल · दोस्त), one shown at a time; move a group via ⋯", async ({ page }) => {
  await signInAs(page, "Amit Sharma"); // in Sharma Family and Delhi Friends
  await expect(page.getByRole("tab")).toHaveCount(3);
  await expect(tab(page, "paternal")).toHaveAttribute("aria-selected", "true");
  await expect(tab(page, "paternal")).toContainText("1");
  await expect(panel(page)).toContainText("Sharma Family");
  await expect(panel(page)).not.toContainText("Delhi Friends");
  await tab(page, "friends").click();
  await expect(panel(page)).toContainText("Delhi Friends");
  await tab(page, "maternal").click();
  await expect(panel(page)).toContainText("का अभी कोई group नहीं");
  await expect(page.getByTestId("circles-privacy")).toContainText("एक-दूसरे को नहीं दिखते");
  // no clutter: the move options stay hidden until ⋯
  await tab(page, "paternal").click();
  await expect(page.getByTestId("move-panel")).toHaveCount(0);
  await page.getByRole("button", { name: "Move Sharma Family to another column" }).click();
  await page.getByTestId("move-panel").getByRole("button", { name: /ननिहाल/ }).click();
  await expect(tab(page, "maternal")).toHaveAttribute("aria-selected", "true");
  await expect(panel(page)).toContainText("Sharma Family");
});

test("the column is personal: moving it for me doesn't move it for others", async ({ page }) => {
  await signInAs(page, "Amit Sharma");
  await page.getByRole("button", { name: "Move Sharma Family to another column" }).click();
  await page.getByTestId("move-panel").getByRole("button", { name: /ननिहाल/ }).click();
  await go(page, "/profile/");
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.waitForURL(/\/(home|onboarding)\/$/);
  if (page.url().includes("onboarding")) await page.getByRole("button", { name: "Skip" }).click();
  await expect(tab(page, "paternal")).toHaveAttribute("aria-selected", "true");
  await expect(panel(page)).toContainText("Sharma Family");
});

test("the groups can't see each other: Priya (Sharma Family only) can't open Delhi Friends", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  for (const id of ["maternal", "paternal", "friends"]) {
    await tab(page, id).click();
    await expect(panel(page)).not.toContainText("Delhi Friends");
  }
  await go(page, "/community/?id=delhi-friends");
  await expect(page.getByTestId("private-wall")).toBeVisible();
});

test("+ group from the ननिहाल tab creates a group there", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await tab(page, "maternal").click();
  await panel(page).getByTestId("circle-new-maternal").click();
  await expect(page).toHaveURL(/\/communities\/new\/\?circle=maternal$/);
  await expect(page.getByTestId("circle-choice").getByRole("button", { name: /ननिहाल/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Community name").fill("Verma Nanihal");
  await page.getByRole("button", { name: "Create community" }).click();
  await expect(page).toHaveURL(/\/community\/\?id=verma-nanihal-/);
  await go(page, "/home/");
  await tab(page, "maternal").click();
  await expect(panel(page)).toContainText("Verma Nanihal");
});
