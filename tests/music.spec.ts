import { expect, test } from "@playwright/test";
import { MUSIC, type MusicId } from "../lib/invite/music";

// Music choices (14 Dec 2026): 10 licensed tunes, the occasion's best ones first, and "▶ सुनें" to listen before choosing.

test("every tune file exists and is small enough for slow networks", async ({ request }) => {
  for (const id of Object.keys(MUSIC) as MusicId[]) {
    const r = await request.get(MUSIC[id].src);
    expect(r.status(), id).toBe(200);
    expect((await r.body()).length, id).toBeLessThan(800_000);
  }
});

test("the tune picker shows this occasion's tunes first and can play a short preview", async ({ page }) => {
  await page.goto("/studio/");
  await page.getByRole("radio", { name: /Engagement/ }).click();
  await page.getByTestId("use-forever-pass").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();

  const tune = page.getByTestId("builder-tune");
  await expect(tune).toHaveValue("romantic-piano"); // the design's own tune
  const first = await tune.locator("optgroup").first().locator("option").allTextContents();
  expect(first.join("|")).toContain("Romantic Piano");
  expect(first.join("|")).not.toContain("Birthday Party");
  await expect(tune.locator("option")).toHaveCount(Object.keys(MUSIC).length);

  await tune.selectOption("shehnai");
  const asked = page.waitForRequest((r) => r.url().includes("/music/shehnai.mp3"));
  await page.getByTestId("builder-tune-listen").click();
  await asked; // the preview fetched the chosen tune
});
