import { expect, test } from "@playwright/test";

// Creative Studio Phase 3 (14 Dec 2026): the editor in five steps. The form stays one page (nothing hidden);
// the step bar jumps to each part, "Preview" opens the live preview, and step 5 saves and publishes to the same link.

test("editor: five steps take you through design, details, appearance, preview and publish", async ({ page }) => {
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  const steps = page.getByRole("navigation", { name: "Steps" }).getByRole("button");
  await expect(steps).toHaveCount(5);
  await expect(page.getByTestId("builder-step-design")).toHaveAttribute("aria-current", "step");

  await page.getByTestId("builder-step-look").click();
  await expect(page.getByTestId("builder-lang")).toBeInViewport();
  await expect(page.getByTestId("builder-step-look")).toHaveAttribute("aria-current", "step");

  await page.getByTestId("builder-step-publish").click();
  const card = page.getByTestId("builder-step-publish-card");
  await expect(card).toBeInViewport();
  await expect(card.locator('li[data-ok="true"]')).toHaveCount(3); // the sample has names, date and venue
  await expect(card).toContainText("Your draft is private");

  await page.getByTestId("builder-publish-step").click();
  await expect(page.getByTestId("share-panel")).toBeVisible();
  await page.getByTestId("share-close").click();
  await expect(card).toContainText("The link stays the same after every change");

  await page.getByTestId("builder-step-preview").click();
  await expect(page.getByTestId("builder-preview")).toBeInViewport();
});

test("editor: an empty name shows up in the publish checklist", async ({ page }) => {
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await page.getByLabel("Bride's name · दुल्हन").fill("");
  await page.getByTestId("builder-next-details").click();
  await page.getByTestId("builder-step-publish").click();
  await expect(page.getByTestId("builder-step-publish-card")).toContainText("Both names — please fill this in");
});
