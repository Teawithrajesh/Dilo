import { expect, test, type Page } from "@playwright/test";
import { TEST_LINES } from "../lib/diary/hand/font";
import { clusterTexts, layout } from "../lib/diary/hand/layout";
import { clusters, hasStem, shapeCluster, type Info } from "../lib/diary/hand/shape";
import { ENGLISH_ROWS, HINDI_ROWS } from "../lib/diary/hand/sheet";
import type { Glyph, HandSet } from "../lib/diary/hand/types";

// My Diary, Step 1: handwriting proof. Only synthetic letters drawn by code (Kalam font or boxes), never real writing.

const QUICK = [...HINDI_ROWS.flat(), ...ENGLISH_ROWS.flat()].map((i) => i.key).concat(["dot", "ॅ"]);
const quick: Info = { has: (k) => QUICK.includes(k), stem: hasStem };

/** A letter set of plain boxes (one per quick-set shape), enough for the layout rules. */
function boxSet(drop: string[] = []): HandSet {
  const glyphs: Glyph[] = QUICK.filter((k) => !drop.includes(k)).map((k) => {
    const mark = /^[\u093e-\u094d\u0901-\u0903]$/.test(k) || ["reph", "rakar", "rakar-low", "dot", "ॅ"].includes(k);
    return { k, n: 0, d: mark ? "0 -100 60 0 0 60 -60 0" : "0 -1000 500 0 0 1000 -500 0", adv: mark ? 60 : 500, box: [0, mark ? -100 : -1000, mark ? 60 : 500, mark ? -40 : 0],
      ...(mark ? { ax: 0 } : { head: [-1000, 0, 500] as [number, number, number], stem: 450, br: 480 }) };
  });
  return { v: 1, scripts: ["deva", "latn"], pen: 80, slant: 0, made: "2026-12-26", glyphs };
}
const opts = (seed: string) => ({ seed, width: 12000, measure: (t: string, s: number) => t.length * s * 0.5, font: { deva: 1500, latn: 1400 } });

test.describe("Hindi and English text rules (no browser page)", () => {
  test("every test line splits into clusters that rebuild the text exactly", () => {
    for (const line of TEST_LINES) {
      expect(clusterTexts(line).join(""), line).toBe(line.normalize("NFD").replace(/\s/g, ""));
    }
    expect(clusterTexts("श्री कृष्ण की प्रार्थना")).toEqual(["श्री", "कृ", "ष्ण", "की", "प्रा", "र्थ", "ना"]);
    expect(clusterTexts("क्षमा")).toEqual(["क्ष", "मा"]);
  });

  test("cluster rules: conjunct, reph, half form, rakar, nukta, ि, visarga, रु", () => {
    const sh = (t: string) => shapeCluster(clusters(t)[0], quick);
    expect(sh("श्री").units.map((u) => u.key)).toEqual(["श्र"]);
    expect(sh("प्रा")).toMatchObject({ rakar: "rakar", post: ["ा"] });
    expect(sh("र्थ")).toMatchObject({ reph: true, units: [{ key: "थ", form: "full" }] });
    expect(sh("ष्ण").units.map((u) => [u.key, u.form])).toEqual([["ष", "half"], ["ण", "full"]]);
    expect(sh("द्या").units.map((u) => [u.key, u.form])).toEqual([["द", "halant"], ["य", "full"]]);
    expect(sh("ट्रे")).toMatchObject({ rakar: "rakar-low", top: ["े"] });
    expect(sh("वि")).toMatchObject({ pre: "ि", units: [{ key: "व" }] });
    expect(sh("दुः")).toMatchObject({ bottom: ["ु"], visarga: true });
    expect(sh("रु").units[0].key).toBe("रु");
    expect(sh("औ")).toMatchObject({ units: [{ key: "अ" }], post: ["ा"], top: ["ै"] });
    // Precomposed nukta letters (one code point) are split into letter + nukta.
    expect(sh("\u0958")).toMatchObject({ units: [{ key: "क", nukta: true }], missing: [] });
    expect(sh("\u095c")).toMatchObject({ units: [{ key: "ड", nukta: true }] });
    // ZWNJ asks for a visible halant: no conjunct, no half form.
    expect(sh("क्\u200cष").units.map((u) => [u.key, u.form])).toEqual([["क", "halant"], ["ष", "full"]]);
  });

  test("with the quick set only line 8 has missing letters: २ ० ६", () => {
    TEST_LINES.forEach((line, i) => {
      const miss = [...new Set(clusters(line).filter((c) => c.kind !== "space").flatMap((c) => shapeCluster(c, quick).missing))];
      expect(miss, line).toEqual(i === 7 ? ["२", "०", "६"] : []);
    });
  });

  test("drawing: every letter drawn, in order; same entry looks the same; another entry varies", () => {
    const set = boxSet();
    for (const line of TEST_LINES) {
      const l = layout(line, set, opts("entry-1"));
      expect(l.order, line).toEqual(clusterTexts(line));
      for (const op of l.ops) if (op.t === "c") {
        const drawn = op.items.map((i) => i.k);
        for (const k of op.need) expect(drawn, `${line} · ${op.text}`).toContain(k);
      }
      expect(JSON.stringify(layout(line, set, opts("entry-1")))).toBe(JSON.stringify(l));
      expect(JSON.stringify(layout(line, set, opts("entry-2")))).not.toBe(JSON.stringify(l));
    }
    const l8 = layout(TEST_LINES[7], set, opts("e"));
    expect(l8.missing).toEqual(["२", "०", "६"]);
    expect(l8.ops.filter((o) => o.t === "t").map((o) => (o.t === "t" ? o.text : ""))).toEqual(["२०२६,"]);
  });

  test("a missing shape: the whole word goes to the fallback font, never a guessed letter", () => {
    const l = layout("मैंने आज", boxSet(["म"]), opts("e"));
    expect(l.missing).toEqual(["म"]);
    const t = l.ops.filter((o) => o.t === "t");
    expect(t).toHaveLength(1);
    expect(t[0].t === "t" && t[0].text).toBe("मैंने");
    expect(l.ops.some((o) => o.t === "c" && o.text === "आ")).toBe(true);
  });
});

async function photo(page: Page, script: "deva" | "latn", kind: string) {
  const bytes = await page.evaluate(async ([s, k]) => {
    const w = window as unknown as { diloHandSample: (s: string, k: string) => Promise<Blob> };
    return Array.from(new Uint8Array(await (await w.diloHandSample(s, k)).arrayBuffer()));
  }, [script, kind]);
  await page.getByTestId("photo-input").setInputFiles({ name: `${script}-${kind}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(bytes) });
  await expect(page.getByTestId("review")).toBeVisible({ timeout: 60_000 });
}

/** Draws strokes on the finger pad (points in the pad's 340 × 290 box). */
async function draw(page: Page, ...strokes: number[][][]) {
  const b = (await page.getByTestId("finger-pad").boundingBox())!;
  const X = (x: number) => b.x + (x / 340) * b.width, Y = (y: number) => b.y + (y / 290) * b.height;
  for (const pts of strokes) {
    await page.mouse.move(X(pts[0][0]), Y(pts[0][1]));
    await page.mouse.down();
    for (const [x, y] of pts.slice(1)) await page.mouse.move(X(x), Y(y), { steps: 4 });
    await page.mouse.up();
  }
}

async function start(page: Page, script: RegExp) {
  await page.goto("/diary/hand-test/");
  await page.getByRole("radio", { name: script }).click();
  await page.getByRole("button", { name: /Start/ }).click();
}

test.describe("hidden handwriting test page", () => {
  test.setTimeout(150_000);

  test("hidden: noindex, not in the sitemap, DEMO banner, photo stays on the phone", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => { if (r.method() !== "GET" && r.method() !== "HEAD") sent.push(`${r.method()} ${r.url()}`); if (!r.url().startsWith("http://localhost")) sent.push(r.url()); });
    await page.goto("/diary/hand-test/");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByText(/DEMO DATA/)).toBeVisible();
    const sitemap = await (await page.request.get("/sitemap.xml")).text();
    expect(sitemap).not.toContain("diary");
    await page.getByRole("radio", { name: /हिंदी/ }).first().click();
    await page.getByRole("button", { name: /Start/ }).click();
    await photo(page, "deva", "good");
    await expect(page.getByTestId("ready-count")).toHaveText("58 of 58 ready");
    expect(sent).toEqual([]);
  });

  test("both pages → review → save only after the tick → the 8 test lines, complete and in order", async ({ page }) => {
    await start(page, /Both/);
    await page.getByTestId("try-sample").click();
    await expect(page.getByTestId("read-info")).toContainText("58 of 58");
    await page.getByRole("button", { name: /Next: page 2/ }).click();
    await page.getByTestId("try-sample").click();
    await expect(page.getByTestId("read-info")).toContainText("72 of 72");
    await expect(page.getByTestId("ready-count")).toHaveText("130 of 130 ready");
    // Shapes DILO made itself are shown and labelled.
    await expect(page.getByTestId("made-by-dilo")).toContainText("made by DILO");
    await expect(page.getByTestId("half-sample")).toHaveAttribute("data-missing", "");
    // Tap a letter: compare with the photo, redraw, swap or remove.
    await page.locator('[data-testid=cell][data-key="क"]').click();
    await expect(page.getByTestId("cell-actions")).toContainText("Redraw");
    await expect(page.getByTestId("save-letters")).toBeDisabled();
    await page.getByTestId("own-tick").check();
    await page.getByTestId("save-letters").click();
    await expect(page.getByTestId("saved")).toBeVisible();
    const lines = page.getByTestId("hand-line");
    await expect(lines).toHaveCount(8);
    await expect(lines.nth(7)).toHaveAttribute("data-missing", "२ ० ६");
    for (let i = 0; i < 8; i++) {
      await expect(lines.nth(i)).toHaveAttribute("data-order", clusterTexts(TEST_LINES[i]).join("|"));
      if (i < 7) await expect(lines.nth(i)).toHaveAttribute("data-missing", "");
      expect(await lines.nth(i).locator("svg path").count()).toBeGreaterThan(3);
    }
    await expect(page.getByTestId("missing-note")).toContainText("3 letters missing");
    // Same entry → same drawing after a reload; another entry → a little different.
    const first = await lines.nth(0).innerHTML();
    await page.reload();
    await expect(page.getByTestId("hand-line").nth(0)).toBeVisible();
    expect(await page.getByTestId("hand-line").nth(0).innerHTML()).toBe(first);
    await page.getByTestId("new-seed").click();
    await expect.poll(async () => page.getByTestId("hand-line").nth(0).innerHTML()).not.toBe(first);
    // "Add them" opens the finger pad for exactly the missing letters; after that line 8 is complete.
    await page.getByRole("button", { name: /Add them/ }).click();
    for (const k of ["२", "०", "६"]) {
      await expect(page.getByTestId("pad-label")).toHaveText(k);
      await draw(page, [[120, 110], [200, 100], [210, 150], [140, 200], [220, 200]]);
      await page.getByRole("button", { name: "Save" }).click();
    }
    await expect(page.getByTestId("finger-pad")).toHaveCount(0);
    await expect(page.getByTestId("save-letters")).toBeDisabled();
    await page.getByTestId("own-tick").check();
    await page.getByTestId("save-letters").click();
    await expect(page.getByTestId("hand-line").nth(7)).toHaveAttribute("data-missing", "");
    await expect(page.getByTestId("missing-note")).toHaveCount(0);
    // Delete: gone from the phone.
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete my handwriting" }).click();
    await expect(page.getByRole("button", { name: /Start/ })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("dilo-hand-v1"))).toBeNull();
  });

  test("bad photos get plain messages: blurred, too dark, cut off, a letter missing in a row", async ({ page }) => {
    await start(page, /हिंदी/);
    const cases: [string, string, RegExp][] = [
      ["blur", "blur", /blurred/],
      ["dark", "dark", /Too dark/],
      ["cut", "cut", /whole page/],
      ["missing", "count", /Row 2 has 9 letters, we expected 10/],
    ];
    for (const [kind, code, text] of cases) {
      await photo(page, "deva", kind);
      await expect(page.locator(`[data-testid=problems] [data-code=${code}]`), kind).toContainText(text);
      await page.getByRole("button", { name: /Photo of page 1 again/ }).click();
    }
  });

  test("printed A4 sheet: the 4 corner squares are found and every box is read", async ({ page }) => {
    await start(page, /English/);
    await photo(page, "latn", "sheet");
    await expect(page.getByTestId("read-info")).toContainText("72 of 72");
    await expect(page.getByTestId("read-info")).toContainText("printed sheet found");
    await expect(page.getByTestId("problems")).toHaveCount(0);
  });

  test("way B: draw a letter and a mark with the finger", async ({ page }) => {
    await page.goto("/diary/hand-test/");
    await page.getByRole("radio", { name: /हिंदी/ }).first().click();
    await page.getByRole("button", { name: /Draw with finger instead/ }).click();
    await expect(page.getByTestId("pad-label")).toHaveText("अ");
    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
    await draw(page, [[90, 90], [250, 90]], [[170, 90], [170, 200]], [[170, 140], [120, 120], [110, 160], [170, 150], [220, 130], [230, 170], [200, 200]]);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByTestId("pad-label")).toHaveText("इ");
    await page.getByRole("button", { name: /Close/ }).click();
    await expect(page.locator('[data-testid=cell][data-key="अ"]')).toHaveAttribute("data-ok", "1");
    await page.locator('[data-testid=cell][data-key="ु"]').click();
    await page.getByTestId("cell-actions").getByRole("button", { name: /Draw/ }).click();
    await expect(page.getByTestId("pad-label")).toContainText("कु");
    await draw(page, [[150, 205], [170, 230], [190, 215], [180, 200]]);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator('[data-testid=cell][data-key="ु"]')).toHaveAttribute("data-ok", "1");
    await expect(page.getByTestId("ready-count")).toHaveText("2 of 58 ready");
  });
});
