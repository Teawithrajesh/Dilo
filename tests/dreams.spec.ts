import { expect, test, type Page } from "@playwright/test";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
const title = (page: Page) => page.getByTestId("dream-title");

test("Home shows dreams that came true as round stories, newest first; one opens the event", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await expect(page.getByTestId("dreams-spotlight")).toBeVisible();
  await expect(page.getByTestId("dreams-spotlight")).toContainText("सपने जो पूरे हुए");
  await expect(title(page).first()).toHaveText("Mehendi decor");
  await expect(title(page).nth(1)).toHaveText("Reading glasses");
  await expect(page.getByTestId("dream-card").first()).toContainText("Anjali's Wedding · Sharma Family");
  await page.getByTestId("dream-card").first().click();
  await expect(page).toHaveURL(/\/event\/\?id=anjali-wedding$/);
});

test("only my communities' dreams: a newcomer sees none", async ({ page }) => {
  await signInAs(page, "Ravi Kumar");
  await expect(page.getByTestId("dreams-spotlight")).toHaveCount(0);
});

test("a wish marked covered flashes to the front", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.getByTestId("event-card").filter({ hasText: "Anjali's Wedding" }).click();
  await page.getByTestId("wish").filter({ hasText: "Wedding photography" }).getByRole("button", { name: "Mark covered" }).click();
  await page.getByRole("link", { name: "Sharma Family", exact: true }).click();
  await tab(page, "Home").click();
  await expect(title(page).first()).toHaveText("Wedding photography");
});

test("a reached goal shows as 'Goal reached'", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await page.getByTestId("event-card").filter({ hasText: "Dadi's 75th Birthday" }).click();
  await page.getByRole("button", { name: "Record a contribution" }).click();
  await page.getByLabel("Amount you gave (₹)").fill("9000");
  await page.getByRole("button", { name: "Record contribution" }).click();
  await page.getByRole("link", { name: "Sharma Family", exact: true }).click();
  await tab(page, "Home").click();
  await expect(page.getByTestId("dream-card").first()).toContainText("Goal reached");
  await expect(page.getByTestId("dream-card").first()).toContainText("Dadi's 75th Birthday");
});
