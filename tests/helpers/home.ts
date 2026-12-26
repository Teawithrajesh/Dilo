import { expect, type Page } from "@playwright/test";

/**
 * Home keeps the family content (groups, coming up, dreams that came true) inside the
 * "परिवार और जश्न" tile. Open it once; Home remembers the open tile on this device.
 */
export async function openFamily(page: Page) {
  await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
  const tile = page.getByTestId("tile-family");
  if ((await tile.getAttribute("aria-expanded")) !== "true") await tile.click();
  await expect(page.getByTestId("tile-family-panel")).toBeVisible();
}
