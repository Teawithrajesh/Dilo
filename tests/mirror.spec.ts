import { expect, test, type Page } from "@playwright/test";

// A fake camera (Chromium's test stream) stands in for the phone's front camera.
test.use({ permissions: ["camera"], launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] } });

async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}

test("Mirror: opens the camera, swipes colours, designs, compare, and saves a photo to the phone", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("dilo-style-neha", JSON.stringify({ wear: "women", tone: "wheatish", undertone: "warm", height: "medium", build: "balanced", pref: "both" })));
  await signInAs(page, "Neha Verma");
  await page.goto("/daily/");
  await expect(page.getByTestId("tile-mirror")).toHaveAttribute("data-status", "live");
  await page.getByTestId("tile-mirror").getByRole("link").click();
  await expect(page).toHaveURL(/\/daily\/mirror\/$/);
  await page.getByRole("button", { name: "📷 Mirror खोलो" }).click();
  await expect(page.getByTestId("mirror-canvas")).toBeVisible();
  // the drape is really painted: the bottom of the canvas is maroon-ish
  const px = await page.getByTestId("mirror-canvas").evaluate((c: HTMLCanvasElement) => Array.from(c.getContext("2d")!.getImageData(360, 900, 1, 1).data));
  expect(px[0]).toBeGreaterThan(px[2]);
  await expect(page.getByTestId("mirror-colour")).toHaveText("मैरून");
  await expect(page.getByTestId("mirror-fit")).toHaveAttribute("data-fit", "great");
  await expect(page.getByTestId("mirror-fit")).toContainText("gold");
  await page.getByRole("button", { name: "Next colour" }).click();
  await expect(page.getByTestId("mirror-colour")).toHaveText("सरसों पीला");
  await page.getByRole("radio", { name: "रॉयल नीला" }).click();
  await expect(page.getByTestId("mirror-fit")).toHaveAttribute("data-fit", "less");
  await page.getByRole("radio", { name: "बांधनी" }).click();
  await expect(page.getByRole("radio", { name: "बांधनी" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "⚖️ दो रंग साथ में" }).click();
  await expect(page.getByTestId("mirror-colour")).toContainText("vs");
  const download = page.waitForEvent("download");
  await page.getByTestId("mirror-capture").click();
  expect((await download).suggestedFilename()).toBe("DILO-mirror-royal-blue.png");
  await expect(page.getByRole("status").filter({ hasText: "save हो गई" })).toBeVisible();
});

test("Mirror without a style card nudges to make one; works with a chosen photo too", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.goto("/daily/mirror/");
  await expect(page.getByRole("link", { name: /style card भरो/ })).toBeVisible();
  await page.getByTestId("mirror-photo").setInputFiles("public/brand/dilo-mascot.png");
  await expect(page.getByTestId("mirror-canvas")).toBeVisible();
  await expect(page.getByTestId("mirror-fit")).toHaveAttribute("data-fit", "ok");
});

test("camera refused: a clear message and the photo option", async ({ browser }) => {
  const ctx = await browser.newContext({ permissions: [] });
  const page = await ctx.newPage();
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError")); });
  await signInAs(page, "Priya Sharma");
  await page.goto("/daily/mirror/");
  await page.getByRole("button", { name: "📷 Mirror खोलो" }).click();
  await expect(page.getByTestId("camera-denied")).toBeVisible();
  await expect(page.getByTestId("mirror-photo")).toBeAttached();
  await ctx.close();
});
