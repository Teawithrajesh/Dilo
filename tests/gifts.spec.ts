import { expect, test } from "@playwright/test";

test("gift finder: type a product, get a safe search link for each shop", async ({ page }) => {
  await page.goto("/gifts/");
  await expect(page.getByTestId("gift-shops")).toHaveCount(0);
  await page.getByRole("button", { name: "Smartwatch" }).click();
  await expect(page.getByTestId("gift-query")).toHaveValue("Smartwatch");
  await page.getByTestId("gift-query").fill("boAt Airdopes 141 & case");
  const links = page.getByTestId("gift-shops").locator("a");
  await expect(links).toHaveCount(4);
  await expect(links.first()).toHaveAttribute("href", "https://www.amazon.in/s?k=boAt%20Airdopes%20141%20%26%20case");
  await expect(links.nth(1)).toHaveAttribute("rel", "noopener noreferrer");
});

test("gift finder opens from the front page without signing in", async ({ page }) => {
  await page.goto("/welcome/");
  await page.getByTestId("welcome-gifts").click();
  await expect(page).toHaveURL(/\/gifts\/$/);
  await expect(page.getByTestId("gift-query")).toBeVisible();
});
