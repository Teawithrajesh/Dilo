import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// My Diary, Step 1 (founder, 26 Dec 2026): speak or type → a stylish dated page, one photo (original / colour / B&W
// sketch), kept on this phone. Speech is faked here: the test never uses a real microphone or speech service.

test.use({ timezoneId: "Asia/Kolkata" });
const DAY1 = new Date("2026-12-26T10:15:00+05:30");
const DAY2 = new Date("2026-12-27T00:10:00+05:30"); // just after midnight in India (still 26 Dec in UTC)

type SpeechScript = { phrases: (string | null)[]; error?: string };
/** A stand-in for the browser's speech engine: each round says the next phrase (null = silence), then ends. */
async function fakeSpeech(page: Page, script: SpeechScript | "none") {
  await page.addInitScript((s) => {
    const w = window as unknown as Record<string, unknown>;
    delete w.SpeechRecognition;
    delete w.webkitSpeechRecognition;
    if (s === "none") return;
    const sc: SpeechScript = s;
    const log = { made: 0, langs: [] as string[] };
    w.__speech = log;
    class Fake {
      lang = ""; continuous = true; interimResults = false; maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null; onerror: ((e: unknown) => void) | null = null; onend: (() => void) | null = null;
      private n = log.made++;
      private ended = false;
      start() {
        log.langs.push(this.lang);
        setTimeout(() => {
          if (sc.error) { this.onerror?.({ error: sc.error }); return this.end(); }
          const said = sc.phrases[this.n];
          if (said) {
            this.onresult?.({ results: [Object.assign([{ transcript: said.slice(0, 4) }], { isFinal: false })] });
            this.onresult?.({ results: [Object.assign([{ transcript: said }], { isFinal: true })] });
          }
          setTimeout(() => this.end(), 40);
        }, 60);
      }
      stop() { this.end(); }
      private end() { if (!this.ended) { this.ended = true; this.onend?.(); } }
    }
    w.webkitSpeechRecognition = Fake;
  }, script);
}

const diary = (page: Page) => page.getByTestId("diary");
async function openDiary(page: Page, name = "आशा की डायरी") {
  await page.goto("/diary/");
  await expect(page.getByTestId("diary-cover")).toBeVisible();
  await page.getByTestId("diary-name").fill(name);
  await page.getByTestId("diary-open").click();
  await expect(diary(page)).toHaveAttribute("data-view", "book");
}
const saved = (page: Page) => expect(page.getByTestId("diary-saved")).toHaveText("✓ इसी phone पर save हुआ · Saved on this phone");

/** A JPEG made in the page: noisy, so it is large (well over 200 KB). */
async function bigJpeg(page: Page) {
  const bytes = await page.evaluate(async () => {
    const c = document.createElement("canvas"); c.width = 3000; c.height = 2200;
    const x = c.getContext("2d")!;
    const g = x.createLinearGradient(0, 0, 3000, 2200); g.addColorStop(0, "#f6a"); g.addColorStop(1, "#39f");
    x.fillStyle = g; x.fillRect(0, 0, 3000, 2200);
    for (let i = 0; i < 40000; i++) { x.fillStyle = `hsl(${i % 360} 70% ${30 + (i % 50)}%)`; x.fillRect((i * 7919) % 3000, (i * 104729) % 2200, 9, 9); }
    const b = await new Promise<Blob>((r) => c.toBlob((v) => r(v!), "image/jpeg", 0.97));
    return Array.from(new Uint8Array(await b.arrayBuffer()));
  });
  return Buffer.from(bytes);
}
/** What is stored on this phone for the open diary (read straight from IndexedDB). */
const stored = (page: Page, owner = "demo") => page.evaluate((o) => new Promise<{ book: Record<string, unknown>; pages: Record<string, unknown>[] }>((res) => {
  const r = indexedDB.open(`dilo-diary-${o}`);
  r.onsuccess = () => {
    const st = r.result.transaction("kv").objectStore("kv");
    const all = st.getAll(), keys = st.getAllKeys();
    all.onsuccess = () => keys.onsuccess = () => {
      const m = new Map(keys.result.map((k, i) => [String(k), all.result[i]]));
      const book = m.get("book") as Record<string, unknown>;
      const pages = ((book?.order as string[]) ?? []).map((id) => {
        const p = m.get(`page:${id}`) as Record<string, unknown>;
        return { ...p, photo: p.photo ? { size: (p.photo as Blob).size, type: (p.photo as Blob).type } : null };
      });
      res({ book, pages });
    };
  };
}), owner);

test("cover with the name, then today's page: the date is marked by itself when writing starts", async ({ page }) => {
  await page.clock.setFixedTime(DAY1);
  await fakeSpeech(page, "none");
  await page.goto("/diary/");
  await expect(page.getByText("DEMO DATA · Prototype only, nothing is saved")).toBeVisible();
  await expect(page.getByTestId("diary-cover-name")).toHaveText("मेरी डायरी");
  await page.getByTestId("diary-name").fill("आशा की डायरी");
  await expect(page.getByTestId("diary-cover-name")).toHaveText("आशा की डायरी");
  await page.getByRole("radio", { name: "मखमल · Velvet" }).click();
  await expect(page.locator(".dy-cover")).toHaveAttribute("data-cover", "velvet");
  await expect(page.locator(".dy-site")).toContainText("dilowish.com");
  await page.getByTestId("diary-open").click();
  await expect(diary(page)).toHaveAttribute("data-view", "book");

  await expect(page.getByTestId("diary-date")).toContainText("लिखना शुरू करते ही आज की तारीख़ अपने-आप लग जाएगी");
  await page.getByTestId("diary-words").fill("आज माँ के साथ मंदिर गए");
  await expect(page.getByTestId("diary-date")).toContainText("शनिवार, 26 दिसंबर 2026");
  await expect(page.getByTestId("diary-date")).toContainText("Saturday, 26 December 2026");
  await expect(page.getByTestId("diary-text")).toHaveText("आज माँ के साथ मंदिर गए");
  await expect(page.locator(".dy-foot")).toContainText("dilowish.com");
  await page.getByRole("button", { name: "।", exact: true }).click();
  await expect(page.getByTestId("diary-words")).toHaveValue("आज माँ के साथ मंदिर गए। ");
  await saved(page);
  const s = await stored(page);
  expect(s.book).toMatchObject({ name: "आशा की डायरी", cover: "velvet", opened: true });
  expect(s.pages).toHaveLength(1);
  expect(s.pages[0]).toMatchObject({ day: "2026-12-26", started: "10:15", edited: null });

  // Coming back the same day opens the same page (the cover only when asked for)
  await page.reload();
  await expect(diary(page)).toHaveAttribute("data-view", "book");
  await expect(page.getByTestId("diary-text")).toHaveText("आज माँ के साथ मंदिर गए।");
  await page.goto("/diary/#cover");
  await expect(page.getByTestId("diary-cover-name")).toHaveText("आशा की डायरी");
});

test("a new day opens a fresh page (India time, just after midnight); writing on yesterday's page adds an edited note", async ({ page }) => {
  await page.clock.setFixedTime(DAY1);
  await fakeSpeech(page, "none");
  await openDiary(page);
  await page.getByTestId("diary-words").fill("पहला दिन");
  await saved(page);

  await page.clock.setFixedTime(DAY2);
  await page.reload();
  await expect(page.getByTestId("diary-pageno")).toHaveText("2 / 2");
  await expect(page.getByTestId("diary-date")).toContainText("लिखना शुरू करते ही");
  await page.getByTestId("diary-words").fill("दूसरा दिन");
  await expect(page.getByTestId("diary-date")).toContainText("रविवार, 27 दिसंबर 2026");

  await page.getByTestId("diary-prev").click();
  await expect(page.getByTestId("diary-date")).toContainText("शनिवार, 26 दिसंबर 2026");
  await page.getByTestId("diary-words").fill("पहला दिन, और याद आया");
  await expect(page.getByTestId("diary-date")).toContainText("बदला गया 27 दिसंबर");
  await saved(page);
  const s = await stored(page);
  expect(s.pages.map((p) => [p.day, p.edited, p.text])).toEqual([["2026-12-26", "2026-12-27", "पहला दिन, और याद आया"], ["2026-12-27", null, "दूसरा दिन"]]);
});

test("speaking: asks first, uses the chosen language, adds each phrase exactly once, and stops on Stop", async ({ page }) => {
  await page.clock.setFixedTime(DAY1);
  await fakeSpeech(page, { phrases: ["आज बहुत अच्छा दिन था", null, "and then we had tea", null, null, null, null, null] });
  await openDiary(page);
  expect(await page.evaluate(() => (window as unknown as { __speech: { made: number } }).__speech.made)).toBe(0); // no mic until the person taps

  await page.getByTestId("diary-mic").click();
  await expect(page.getByTestId("diary-consent")).toContainText("DILO खुद आवाज़ न record करता है, न रखता है");
  expect(await page.evaluate(() => (window as unknown as { __speech: { made: number } }).__speech.made)).toBe(0);
  await page.getByTestId("diary-consent-yes").click();
  await expect(page.getByTestId("diary-mic")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("diary-words")).toHaveValue("आज बहुत अच्छा दिन था and then we had tea");
  await expect(page.getByTestId("diary-date")).toContainText("शनिवार, 26 दिसंबर 2026");
  await page.getByTestId("diary-mic").click();
  await expect(page.getByTestId("diary-mic")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("diary-words")).toHaveValue("आज बहुत अच्छा दिन था and then we had tea");
  const langs = await page.evaluate(() => (window as unknown as { __speech: { langs: string[] } }).__speech.langs);
  expect(new Set(langs)).toEqual(new Set(["hi-IN"]));

  // the yes is remembered; English uses en-IN
  await page.getByRole("radio", { name: "English" }).click();
  await saved(page);
  await page.reload();
  await page.getByTestId("diary-mic").click();
  await expect(page.getByTestId("diary-consent")).toHaveCount(0);
  await expect(page.getByTestId("diary-mic")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("diary-mic").click();
  const after = await page.evaluate(() => (window as unknown as { __speech: { langs: string[] } }).__speech.langs);
  expect(after.at(-1)).toBe("en-IN");
});

test("speaking: a refused mic says so plainly; a browser without speech shows typing only", async ({ page, browser }) => {
  await fakeSpeech(page, { phrases: [], error: "not-allowed" });
  await openDiary(page);
  await page.getByTestId("diary-mic").click();
  await page.getByTestId("diary-consent-yes").click();
  await expect(page.getByTestId("diary-status")).toContainText("Mic की इजाज़त नहीं मिली");
  await expect(page.getByTestId("diary-mic")).toHaveAttribute("aria-pressed", "false");

  const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata" });
  const other = await ctx.newPage();
  await fakeSpeech(other, "none");
  await openDiary(other);
  await expect(other.getByTestId("diary-mic")).toHaveCount(0);
  await expect(other.getByTestId("diary-no-speech")).toContainText("इस browser में बोलकर लिखना नहीं चलता");
  await other.getByTestId("diary-words").fill("type करके भी लिख सकते हैं");
  await expect(other.getByTestId("diary-text")).toHaveText("type करके भी लिख सकते हैं");
  await ctx.close();
});

test("photo: made small (≤ 200 KB) on the phone; colour and B&W sketch, back to the original, remove", async ({ page }) => {
  await fakeSpeech(page, "none");
  await openDiary(page);
  const big = await bigJpeg(page);
  expect(big.length).toBeGreaterThan(400 * 1024);
  await page.getByTestId("diary-photo-input").setInputFiles({ name: "IMG_2001.jpg", mimeType: "image/jpeg", buffer: big });
  await expect(page.getByTestId("diary-photo")).toHaveAttribute("data-mode", "original");
  await expect(page.getByTestId("diary-date")).not.toContainText("लिखना शुरू करते ही"); // a photo starts the page too
  await saved(page);
  let s = await stored(page);
  expect(s.pages[0].photo).toMatchObject({ type: "image/jpeg" });
  expect((s.pages[0].photo as { size: number }).size).toBeLessThanOrEqual(200 * 1024);

  const src = () => page.getByTestId("diary-photo").locator("img").getAttribute("src");
  const original = await src();
  await page.getByRole("radio", { name: /रंगीन स्केच · Colour sketch/ }).click();
  await expect(page.getByTestId("diary-photo").locator("img")).toHaveAttribute("data-shown", "colour-2");
  await expect.poll(src).not.toBe(original);
  await page.getByRole("radio", { name: /गहरा · Dark/ }).click();
  await page.getByRole("radio", { name: /ब्लैक एंड वाइट स्केच · B&W sketch/ }).click();
  await expect(page.getByTestId("diary-photo").locator("img")).toHaveAttribute("data-shown", "bw-3");
  // the B&W sketch really is grey
  const grey = await page.getByTestId("diary-photo").locator("img").evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const c = document.createElement("canvas"); c.width = 60; c.height = 45;
    const x = c.getContext("2d")!; x.drawImage(img, 0, 0, 60, 45);
    const d = x.getImageData(0, 0, 60, 45).data; let worst = 0;
    for (let i = 0; i < d.length; i += 4) worst = Math.max(worst, Math.abs(d[i] - d[i + 1]), Math.abs(d[i + 1] - d[i + 2]));
    return worst;
  });
  expect(grey).toBeLessThan(16);
  await page.getByRole("radio", { name: /असली · Original/ }).click();
  await expect(page.getByTestId("diary-photo")).toHaveAttribute("data-mode", "original");
  await saved(page);
  s = await stored(page);
  expect(s.pages[0]).toMatchObject({ mode: "original", strength: 3 }); // only the choice is saved; the original photo stays
  await page.getByTestId("diary-photo-remove").click();
  await expect(page.getByTestId("diary-photo")).toHaveCount(0);
  await saved(page);
  s = await stored(page);
  expect(s.pages[0].photo).toBeNull();
});

test("photo: a HEIC picture is converted on the phone (≤ 200 KB JPEG); a broken HEIC or file gets a clear message", async ({ page }) => {
  await fakeSpeech(page, "none");
  const big: string[] = []; // the ~3 MB converter must load only once a HEIC photo is chosen
  page.on("response", async (r) => { if (/\/_next\/static\/chunks\/.+\.js$/.test(r.url()) && (await r.body().catch(() => Buffer.alloc(0))).length > 2_000_000) big.push(r.url()); });
  await openDiary(page);
  await page.getByTestId("diary-words").fill("बिना HEIC के");
  await saved(page);
  expect(big).toEqual([]);
  // A real HEIC (made for the test: a coloured picture, no person), which this browser can't open by itself
  await page.getByTestId("diary-photo-input").setInputFiles("tests/fixtures/sample-landscape.heic");
  await expect(page.getByTestId("diary-photo")).toHaveAttribute("data-mode", "original", { timeout: 30_000 });
  expect(big).toHaveLength(1);
  await expect(page.getByTestId("diary-status")).toHaveText("");
  await saved(page);
  const s = await stored(page);
  expect(s.pages[0].photo).toMatchObject({ type: "image/jpeg" });
  expect((s.pages[0].photo as { size: number }).size).toBeLessThanOrEqual(200 * 1024);
  const size = await page.getByTestId("diary-photo").locator("img").evaluate(async (img: HTMLImageElement) => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; });
  expect(size).toEqual([1400, 1050]); // 1600 × 1200 made smaller, shape kept
  await page.getByRole("radio", { name: /ब्लैक एंड वाइट स्केच · B&W sketch/ }).click();
  await expect(page.getByTestId("diary-photo").locator("img")).toHaveAttribute("data-shown", "bw-2"); // a new page starts at the middle strength

  // Only the header of a HEIC: it can't be converted, so the person is told what to do
  await page.getByTestId("diary-new").click();
  const broken = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic\0\0\0\0mif1heic"), Buffer.alloc(600, 7)]);
  await page.getByTestId("diary-photo-input").setInputFiles({ name: "IMG_3001.HEIC", mimeType: "image/heic", buffer: broken });
  await expect(page.getByTestId("diary-status")).toContainText("यह HEIC फ़ोटो बदल नहीं सकी", { timeout: 30_000 });
  await expect(page.getByTestId("diary-status")).toContainText("heic-convert");
  await expect(page.getByTestId("diary-photo")).toHaveCount(0);
  await page.getByTestId("diary-photo-input").setInputFiles({ name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a photo") });
  await expect(page.getByTestId("diary-status")).toContainText("यह फ़ोटो नहीं खुल सकी");
});

test("photo: if the HEIC converter can't be downloaded, the message says so", async ({ page }) => {
  await fakeSpeech(page, "none");
  await openDiary(page);
  await page.route(/\/_next\/static\/chunks\//, (r) => r.abort()); // every new piece of code fails to load from now on
  await page.getByTestId("diary-photo-input").setInputFiles("tests/fixtures/sample-landscape.heic");
  await expect(page.getByTestId("diary-status")).toContainText("HEIC फ़ोटो बदलने वाला हिस्सा load नहीं हो सका", { timeout: 30_000 });
  await expect(page.getByTestId("diary-photo")).toHaveCount(0);
});

test("pages: new page, previous and next, swipe, delete needs a second tap; everything is still there after a reload", async ({ page }) => {
  await page.clock.setFixedTime(DAY1);
  await fakeSpeech(page, "none");
  await openDiary(page);
  await page.getByTestId("diary-words").fill("एक");
  await page.getByTestId("diary-new").click();
  await expect(page.getByTestId("diary-pageno")).toHaveText("2 / 2");
  await page.getByTestId("diary-new").click(); // an empty page is already waiting: no third page
  await expect(page.getByTestId("diary-pageno")).toHaveText("2 / 2");
  await page.getByTestId("diary-words").fill("दो");
  await page.getByTestId("diary-new").click();
  await page.getByTestId("diary-words").fill("तीन");
  await expect(page.getByTestId("diary-pageno")).toHaveText("3 / 3");
  await expect(page.locator(".dy-foot .num")).toHaveText("पन्ना 3");

  await page.getByTestId("diary-page").scrollIntoViewIfNeeded();
  const box = (await page.getByTestId("diary-page").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId("diary-pageno")).toHaveText("2 / 3");
  await expect(page.getByTestId("diary-text")).toHaveText("दो");

  await page.getByTestId("diary-delete").click();
  await expect(page.getByTestId("diary-delete")).toHaveText("पक्का? फिर से दबाएँ");
  await expect(page.getByTestId("diary-pageno")).toHaveText("2 / 3");
  await page.getByTestId("diary-delete").click();
  await expect(page.getByTestId("diary-pageno")).toHaveText("2 / 2");
  await expect(page.getByTestId("diary-text")).toHaveText("तीन");
  await page.getByRole("radio", { name: "गुलाबी · Rose" }).click();
  await saved(page);

  await page.reload();
  await expect(page.getByTestId("diary-pageno")).toHaveText("2 / 2");
  await expect(page.getByTestId("diary-page")).toHaveAttribute("data-style", "rose");
  await page.getByTestId("diary-prev").click();
  await expect(page.getByTestId("diary-text")).toHaveText("एक");
  expect((await stored(page)).pages.map((p) => p.text)).toEqual(["एक", "तीन"]);
});

test("Home's diary tile and the बनाएँ page open the diary; its 'यह क्या है?' strip explains it", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await page.getByTestId("tile-diary").click();
  const panel = page.getByTestId("tile-diary-panel");
  await expect(panel).not.toContainText("जल्द");
  await expect(panel.getByRole("link", { name: /आज का पन्ना/ })).toHaveAttribute("href", "/diary/");
  await expect(panel.getByRole("link", { name: /नाम और कवर/ })).toHaveAttribute("href", "/diary/#cover");
  await panel.getByRole("link", { name: /आज का पन्ना/ }).click();
  await expect(page).toHaveURL(/\/diary\/$/);
  await expect(page.getByTestId("page-help")).toContainText("अभी यह सिर्फ़ इसी phone पर रहती है");
  await page.goto("/create/");
  await page.getByTestId("create-diary").click();
  await expect(page).toHaveURL(/\/diary\/$/);
});

test("diary: 44 px targets, no side-scroll, no accessibility problems on the cover and on a page (all 3 designs)", async ({ page }) => {
  await fakeSpeech(page, { phrases: [] });
  await page.goto("/diary/");
  await expect(page.getByTestId("diary-cover")).toBeVisible();
  const axe = () => new AxeBuilder({ page }).include('[data-testid="diary"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const small = () => page.locator("main a, main button, main input:not([type=file]), header a").evaluateAll((els) => els.filter((e) => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (r.height < 44 || r.width < 44);
  }).map((e) => e.textContent?.trim() || e.getAttribute("aria-label")));
  expect((await axe()).violations.map((v) => v.id)).toEqual([]);
  expect(await small()).toEqual([]);
  await page.getByTestId("diary-name").fill("Asha's diary");
  await page.getByTestId("diary-open").click();
  await page.getByTestId("diary-words").fill("A calm evening.");
  for (const style of ["क्लासिक · Ivory", "गुलाबी · Rose", "रात · Midnight"]) {
    await page.getByRole("radio", { name: style }).click();
    expect((await axe()).violations.map((v) => `${style} ${v.id}`)).toEqual([]);
  }
  expect(await small()).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test.describe("live site", () => {
  test.use({ baseURL: "http://localhost:4174" });
  const UID = "8a3c1e2f-0000-4000-8000-00000000d1a1";
  test.beforeEach(async ({ page }) => {
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  });

  test("signed out: the diary asks to sign in", async ({ page }) => {
    await page.goto("/diary/");
    await expect(page.getByTestId("diary-signin")).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in with email" })).toHaveAttribute("href", "/login/?next=%2Fdiary%2F");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("signed in: the diary is kept per account on this phone, and nothing is written to the database", async ({ page }) => {
    const sent: string[] = [];
    // the signed-in app reads its usual lists; the diary itself must write nothing (no POST/PATCH/PUT, no upload)
    page.on("request", (r) => { if (/supabase\.co\/(rest|storage)/.test(r.url()) && r.method() !== "GET" && !/record_visit/.test(r.url())) sent.push(`${r.method()} ${r.url()}`); });
    await page.addInitScript((uid) => {
      localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "owner@example.com" } }));
    }, UID);
    await fakeSpeech(page, "none");
    await openDiary(page, "Asha");
    await page.getByTestId("diary-words").fill("केवल इसी phone पर");
    await saved(page);
    expect((await stored(page, UID)).pages[0]).toMatchObject({ text: "केवल इसी phone पर" });
    expect(sent).toEqual([]);
  });
});
