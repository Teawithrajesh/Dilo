import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { normWall } from "../lib/dreamlive/render";

// DILO DreamLive step 3 (18 Dec 2026): free canvas editor — drag/pinch or buttons to move and resize, text,
// 5 fonts, colours, brightness/contrast, colour wash, layer order, undo/redo (30 steps), draft autosave.

const NOW = new Date("2026-12-18T10:00:00+05:30");
const DREAM = { category: "home", affirmation: "x", targetDate: "2028-12-31", targetTime: "" };

async function seed(page: Page, patch: Record<string, unknown> = {}) {
  await page.goto("/dreamlive/");
  await page.evaluate((patch) => {
    const now = new Date().toISOString();
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify({ v: 1, dreams: [{
      id: "dr_a", category: "home", customCategory: "", title: "Our sea-facing home in Goa", why: "Secret why", targetDate: "2028-12-31", targetTime: "",
      timezone: "Asia/Kolkata", amount: "5000000", affirmation: "Every day I take one more step toward my home.", photo: "", personalPhoto: "",
      milestones: [], actions: [], progress: 0, status: "active", onWallpaper: true, achievedOn: "", sort: 0, version: 1, createdAt: now, updatedAt: now, ...patch,
    }] }));
  }, patch);
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("dilo-dreamlive:v1")!).dreams[0].wall);
const recordText = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { __drawn: string[] };
  w.__drawn = [];
  const orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t: string, ...rest: [number, number]) { w.__drawn.push(String(t)); return orig.call(this, t, ...rest); };
});
const drawn = (page: Page) => page.evaluate(() => (window as unknown as { __drawn: string[] }).__drawn.join(" "));

/** Drags on the preview from one point to another (fractions of the picture). */
async function drag(page: Page, from: [number, number], to: [number, number]) {
  const b = (await page.getByTestId("dl-edit-canvas").boundingBox())!;
  await page.mouse.move(b.x + b.width * from[0], b.y + b.height * from[1]);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * to[0], b.y + b.height * to[1], { steps: 6 });
  await page.mouse.up();
}

test.use({ timezoneId: "Asia/Kolkata" });
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("a saved wallpaper is checked and every number put back in range", () => {
  const w = normWall({ spec: 1, design: "midnight", focusX: 9, focusY: -2, bright: 500, fields: { title: "yes" }, edit: {
    zoom: 99, contrast: -99, overlay: { color: "red", strength: 500, from: "side" }, block: { dx: 3, dy: -3, scale: 0 }, font: "comic", ink: "#12345", order: ["nope", "t1", "t1"],
    texts: [{ id: "t1", text: "x".repeat(200), x: 2, y: -1, size: 99, font: "comic", color: "blue" }, ...Array.from({ length: 9 }, (_, i) => ({ id: `n${i}`, text: "a" }))],
  } }, DREAM);
  expect(w).toMatchObject({ focusX: 1, focusY: 0, bright: 40, fields: { title: true } });
  expect(w.edit).toMatchObject({ zoom: 3, contrast: -40, overlay: { color: "#000000", strength: 80, from: "bottom" }, block: { dx: 0.5, dy: -0.9, scale: 0.6 }, font: "", ink: "" });
  expect(w.edit!.texts).toHaveLength(5);
  expect(w.edit!.texts[0]).toMatchObject({ x: 1, y: 0, size: 20, font: "jakarta", color: "#ffffff" });
  expect(w.edit!.texts[0].text).toHaveLength(60);
  expect(w.edit!.order).toEqual(["t1", "block", "n0", "n1", "n2", "n3"]);
  expect(normWall({ spec: 2, design: "midnight" }, DREAM).design).toBe("royal-gold");
});

test("drag to move the words and the photo, add text, fonts, colours, layers — then save", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await recordText(page);
  await seed(page);
  await page.goto("/dreamlive/wallpaper/?id=dr_a");
  await page.getByTestId("dl-wall-edit").click();
  await expect(page).toHaveURL(/\/dreamlive\/canvas\/\?id=dr_a/);
  await expect(page.getByRole("status").first()).toContainText("DEMO DATA");
  const canvas = page.getByTestId("dl-edit-canvas");
  await expect(page.getByTestId("dl-canvas-save")).toBeDisabled();

  await drag(page, [0.5, 0.75], [0.5, 0.65]); // grab the design words
  await expect(canvas).toHaveAttribute("data-sel", "block");
  await expect(page.getByTestId("dl-sel-box")).toBeVisible();
  await drag(page, [0.5, 0.1], [0.3, 0.1]); // empty top area = the photo
  await expect(canvas).toHaveAttribute("data-sel", "photo");

  await page.getByTestId("dl-tab-text").click();
  await page.getByTestId("dl-text-new").fill("Goa 2028");
  await page.getByTestId("dl-text-add").click();
  await expect(canvas).toHaveAttribute("data-sel", /^tx_/);
  await page.getByTestId("dl-text-font").selectOption("vibes");
  await page.getByTestId("dl-text-color-ffcf5a").click();
  await page.getByTestId("dl-bigger").click();
  expect(await drawn(page)).toContain("Goa 2028");

  await page.getByTestId("dl-tab-photo").click();
  await page.getByTestId("dl-contrast").fill("20");
  await page.getByTestId("dl-tab-overlay").click();
  await page.getByTestId("dl-overlay-color-0a1440").click();
  await page.getByTestId("dl-overlay-top").click();

  await page.getByTestId("dl-tab-layers").click();
  const layers = page.getByTestId("dl-layer");
  await expect(layers.first()).toHaveAttribute("data-id", /^tx_/); // newest text in front
  await layers.first().getByTestId("dl-layer-down").click();
  await expect(layers.first()).toHaveAttribute("data-id", "block");

  await page.getByTestId("dl-canvas-save").click();
  await expect(page.getByTestId("dl-canvas-note")).toContainText("Saved");
  const w = await stored(page);
  expect(w.edit.block.dy).toBeLessThan(0);
  expect(w.focusX).toBeGreaterThan(0.5);
  expect(w.edit).toMatchObject({ contrast: 20, overlay: { color: "#0a1440", strength: 40, from: "top" } });
  expect(w.edit.texts[0]).toMatchObject({ text: "Goa 2028", font: "vibes", color: "#ffcf5a" });
  expect(w.edit.texts[0].size).toBeCloseTo(7.7);
  expect(w.edit.order).toEqual([w.edit.texts[0].id, "block"]);

  // The Wallpaper page draws the same edits.
  await page.goto("/dreamlive/wallpaper/?id=dr_a");
  await expect(page.getByTestId("dl-wall-canvas")).toBeVisible();
  expect(await drawn(page)).toContain("Goa 2028");
  expect(await drawn(page)).not.toContain("Secret why");
  expect(errors).toEqual([]);
});

test("undo and redo, up to 30 steps", async ({ page }) => {
  await seed(page);
  await page.goto("/dreamlive/canvas/?id=dr_a");
  await expect(page.getByTestId("dl-undo")).toBeDisabled();
  await page.getByTestId("dl-text-new").fill("One");
  await page.getByTestId("dl-text-add").click();
  await page.getByTestId("dl-tab-layers").click();
  await expect(page.getByTestId("dl-layer")).toHaveCount(2);
  await page.getByTestId("dl-undo").click();
  await expect(page.getByTestId("dl-layer")).toHaveCount(1);
  await page.getByTestId("dl-redo").click();
  await expect(page.getByTestId("dl-layer")).toHaveCount(2);

  for (let i = 0; i < 35; i++) await page.getByTestId(i % 2 ? "dl-nudge-left" : "dl-nudge-right").click();
  for (let i = 0; i < 30; i++) await page.getByTestId("dl-undo").click();
  await expect(page.getByTestId("dl-undo")).toBeDisabled();
  await expect(page.getByTestId("dl-redo")).toBeEnabled();
});

test("unsaved changes come back as a draft; discard and save clear it", async ({ page }) => {
  await seed(page);
  await page.goto("/dreamlive/canvas/?id=dr_a");
  await page.getByTestId("dl-text-new").fill("Draft words");
  await page.getByTestId("dl-text-add").click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("dilo-dreamlive:draft:dr_a"))).toContain("Draft words");
  await page.reload();
  await expect(page.getByTestId("dl-draft")).toBeVisible();
  await page.getByTestId("dl-tab-layers").click();
  await expect(page.getByTestId("dl-layer")).toHaveCount(2);
  await page.getByTestId("dl-draft-discard").click();
  await expect(page.getByTestId("dl-layer")).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("dilo-dreamlive:draft:dr_a"))).toBeNull();

  await page.getByTestId("dl-nudge-up").click();
  await page.getByTestId("dl-canvas-save").click();
  await page.reload();
  await expect(page.getByTestId("dl-draft")).toHaveCount(0);
  expect((await stored(page)).edit.block.dy).toBeCloseTo(-0.01);
});

test("warns when words go under the clock; reset; PNG at screen size", async ({ page }) => {
  await seed(page);
  await page.goto("/dreamlive/canvas/?id=dr_a");
  await expect(page.getByTestId("dl-unsafe")).toHaveCount(0);
  for (let i = 0; i < 6; i++) await page.getByTestId("dl-smaller").click(); // merged into one step
  for (let i = 0; i < 55; i++) await page.getByTestId("dl-nudge-up").click();
  await expect(page.getByTestId("dl-unsafe")).toBeVisible();
  await page.getByTestId("dl-canvas-reset").click();
  await expect(page.getByTestId("dl-unsafe")).toHaveCount(0);

  const dl = page.waitForEvent("download");
  await page.getByTestId("dl-canvas-download").click();
  const png = readFileSync(await (await dl).path());
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBeGreaterThanOrEqual(720);
  expect(png.readUInt32BE(20)).toBeGreaterThan(png.readUInt32BE(16));
});

test("pinch with two fingers zooms the photo", async ({ page }) => {
  await seed(page);
  await page.goto("/dreamlive/canvas/?id=dr_a");
  await page.getByTestId("dl-tab-photo").click();
  await expect(page.getByTestId("dl-edit-canvas")).toHaveAttribute("data-sel", "photo");
  await page.getByTestId("dl-edit-canvas").evaluate((c) => {
    const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.15;
    const fire = (type: string, id: number, x: number) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: cy, bubbles: true, pointerType: "touch", isPrimary: id === 1 }));
    fire("pointerdown", 1, cx - 20); fire("pointerdown", 2, cx + 20);
    fire("pointermove", 2, cx + 60); // fingers 40 px → 80 px apart = 2× zoom
    fire("pointerup", 2, cx + 60); fire("pointerup", 1, cx - 20);
  });
  await expect(page.getByTestId("dl-zoom")).toHaveValue("2");
});

test("an unknown dream says so", async ({ page }) => {
  await page.goto("/dreamlive/canvas/?id=nope");
  await expect(page.getByTestId("dl-missing")).toBeVisible();
});

for (const width of [360, 390, 412]) {
  test(`canvas editor fits a ${width}px phone with 44 px buttons`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await seed(page);
    await page.goto("/dreamlive/canvas/?id=dr_a");
    await expect(page.getByTestId("dl-edit-canvas")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    for (const id of ["dl-undo", "dl-nudge-up", "dl-bigger", "dl-canvas-save"]) expect((await page.getByTestId(id).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
}
