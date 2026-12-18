import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { crc32, zip } from "../lib/dreamlive/pack";

// DILO DreamLive step 5 (18 Dec 2026): the wallpaper pack (.zip) for the Android test app.
// Pictures are drawn WITHOUT the countdown; the manifest says where the app draws today's "days to go".

const NOW = new Date("2026-12-18T10:00:00+05:30");
const WHY = "Because my family deserves a calm place";

/** Reads a stored (uncompressed) zip: name → bytes, checking each CRC. */
function unzip(b: Buffer) {
  const out = new Map<string, Buffer>();
  let p = 0;
  while (b.readUInt32LE(p) === 0x04034b50) {
    expect(b.readUInt16LE(p + 8)).toBe(0); // stored
    const crc = b.readUInt32LE(p + 14), size = b.readUInt32LE(p + 18), n = b.readUInt16LE(p + 26), extra = b.readUInt16LE(p + 28);
    const name = b.subarray(p + 30, p + 30 + n).toString("utf8");
    const data = b.subarray(p + 30 + n + extra, p + 30 + n + extra + size);
    expect(crc32(data), name).toBe(crc);
    out.set(name, data);
    p += 30 + n + extra + size;
  }
  expect(b.readUInt32LE(p)).toBe(0x02014b50); // central directory follows
  return out;
}

async function seed(page: Page) {
  await page.goto("/dreamlive/");
  await page.evaluate((why) => {
    const now = new Date().toISOString();
    const base = { customCategory: "", why, timezone: "Asia/Kolkata", amount: "5000000", affirmation: "One step every day.", photo: "", personalPhoto: "", milestones: [], actions: [],
      progress: 0, onWallpaper: true, achievedOn: "", version: 2, createdAt: now, updatedAt: now, targetTime: "" };
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify({ v: 1, dreams: [
      { ...base, id: "dr_a", sort: 0, category: "home", title: "Our sea-facing home in Goa", targetDate: "2028-12-31", status: "active" },
      { ...base, id: "dr_b", sort: 1, category: "lifestyle", title: "Morning runs by the sea", targetDate: "2026-12-18", status: "active" },
      { ...base, id: "dr_c", sort: 2, category: "car", title: "Paused dream", targetDate: "2027-06-01", status: "paused" },
      { ...base, id: "dr_d", sort: 3, category: "travel", title: "Not on wallpaper", targetDate: "2027-06-01", status: "active", onWallpaper: false },
    ] }));
  }, WHY);
}

test.use({ timezoneId: "Asia/Kolkata" });
test.beforeEach(async ({ page }) => { await page.clock.setFixedTime(NOW); });

test("zip writer and CRC-32 follow the standard", () => {
  expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  const z = Buffer.from(zip([{ name: "a.txt", data: new TextEncoder().encode("hi") }]));
  expect(unzip(z).get("a.txt")!.toString()).toBe("hi");
});

test("the pack: active wallpaper dreams only, countdown left to the app, nothing private", async ({ page }, info) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __drawn: string[] };
    w.__drawn = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t: string, ...r: [number, number]) { w.__drawn.push(String(t)); return orig.call(this, t, ...r); };
  });
  await seed(page);
  await page.goto("/dreamlive/");
  await expect(page.getByTestId("dl-android")).toContainText("Your 2 active dreams");
  const dl = page.waitForEvent("download");
  await page.getByTestId("dl-pack").click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe("dreamlive-pack.zip");
  await expect(page.getByTestId("dl-pack-note")).toContainText("Pack ready: 2 dreams");

  const raw = readFileSync(await file.path());
  const files = unzip(raw);
  expect([...files.keys()]).toEqual(["manifest.json", "img/dr_a-lock.jpg", "img/dr_a-home.jpg", "img/dr_b-lock.jpg", "img/dr_b-home.jpg"]);
  for (const [n, b] of files) if (n.endsWith(".jpg")) expect([b[0], b[1], b[2]], n).toEqual([0xff, 0xd8, 0xff]);

  const text = files.get("manifest.json")!.toString();
  for (const secret of ["5000000", "amount", WHY, "why"]) expect(text).not.toContain(secret);
  const m = JSON.parse(text);
  expect(m).toMatchObject({ format: "dilo-dreamlive-pack", v: 1 });
  expect(m.size.w).toBeGreaterThanOrEqual(720);
  const [a, b] = m.dreams;
  expect(a).toMatchObject({ id: "dr_a", title: "Our sea-facing home in Goa", targetDate: "2028-12-31", timezone: "Asia/Kolkata", version: 2 });
  // Royal Gold (Auto for a home): one small countdown line on the lock screen and the home screen.
  expect(a.lock.countdown.future.map((i: { tpl: string }) => i.tpl)).toEqual(["{n} {DAYS} TO GO"]);
  expect(a.lock.countdown.today.map((i: { tpl: string }) => i.tpl)).toEqual(["TODAY IS THE DAY"]);
  const item = a.lock.countdown.future[0];
  expect(item.font.family).toBe("cinzel");
  expect(item.x).toBeGreaterThan(0); expect(item.x).toBeLessThan(1);
  expect(item.y).toBeGreaterThan(0.3); expect(item.y).toBeLessThan(0.86); // inside the lock-screen safe area
  expect(item.color).toMatch(/^#[0-9a-f]{6}$/i);
  // The second dream's day is today: only the "today" line.
  expect(b.lock.countdown).toEqual({ future: [], today: [expect.objectContaining({ tpl: "TODAY IS THE DAY" })] });

  // The pictures were drawn without any countdown words.
  const drawn = await page.evaluate(() => (window as unknown as { __drawn: string[] }).__drawn.join(" | "));
  expect(drawn).toContain("OUR SEA-FACING");
  expect(drawn).not.toContain("TO GO");
  expect(drawn).not.toContain("TODAY IS THE DAY");

  // Keep one real pack as the Android app's test fixture (copied by hand when the format changes).
  if (info.project.name === "phone") { mkdirSync("test-results", { recursive: true }); copyFileSync(await file.path(), "test-results/dreamlive-pack.zip"); }
});

test("no dreams for the wallpaper = no pack button to press", async ({ page }) => {
  await page.goto("/dreamlive/");
  await page.evaluate(() => {
    const now = new Date().toISOString();
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify({ v: 1, dreams: [{ id: "dr_x", sort: 0, category: "home", customCategory: "", title: "Paused", why: "", targetDate: "", targetTime: "",
      timezone: "Asia/Kolkata", amount: "", affirmation: "", photo: "", personalPhoto: "", milestones: [], actions: [], progress: 0, status: "paused", onWallpaper: true, achievedOn: "", version: 1, createdAt: now, updatedAt: now }] }));
  });
  await page.reload();
  await expect(page.getByTestId("dl-pack")).toBeDisabled();
});
