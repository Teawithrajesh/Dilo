import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// Business Invitation Studio, step 1 (founder decision T26): five editable designs, the editor, photos, previews,
// PNG / JPG / PDF and sharing. Runs on the phone build (no sign-in, drafts on the device).

const TEMPLATES = ["biz-signature-rose", "biz-infinity-night", "biz-royal-black", "biz-himalayan-luxe", "biz-leadership"];
const KEY = "dilo-biz:demo";

async function newDraft(page: Page, tpl = "biz-signature-rose") {
  await page.goto("/invitations/business/");
  await page.getByTestId(`biz-use-${tpl}`).click();
  await expect(page.getByTestId("biz-editor")).toBeVisible();
  await rendered(page);
  return new URL(page.url()).searchParams.get("id")!;
}

/** Waits until the editor canvas has drawn at least once more than `after`. */
async function rendered(page: Page, after = 0) {
  const c = page.getByTestId("biz-canvas");
  await expect.poll(async () => Number(await c.getAttribute("data-render"))).toBeGreaterThan(after);
  return Number(await c.getAttribute("data-render"));
}
const attr = (page: Page, name: string) => page.getByTestId("biz-canvas").getAttribute(name);
const elements = async (page: Page) => (await attr(page, "data-elements"))!.split(" ");

/** The stored draft, as the editor saved it. */
async function stored(page: Page, id: string) {
  await expect(page.getByTestId("biz-saved")).not.toHaveText("Saving…");
  return page.evaluate(([k, i]) => (JSON.parse(localStorage.getItem(k) || "[]") as { id: string }[]).find((d) => d.id === i), [KEY, id] as const) as Promise<Record<string, any>>; // eslint-disable-line @typescript-eslint/no-explicit-any
}
/** Changes the stored draft directly, then reloads the editor. */
async function patch(page: Page, id: string, fn: string) {
  await page.evaluate(([k, i, f]) => {
    const list = JSON.parse(localStorage.getItem(k) || "[]");
    const d = list.find((x: { id: string }) => x.id === i);
    new Function("d", f)(d);
    localStorage.setItem(k, JSON.stringify(list));
  }, [KEY, id, fn] as const);
  await page.reload();
  await rendered(page);
}

/** A photo made in the page: a soft gradient with shapes and grain, so it compresses like a real photo. */
async function photo(page: Page, w: number, h: number, q: number, grain = 18) {
  const b64 = await page.evaluate(async ([w, h, q, grain]) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d")!;
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#335"); g.addColorStop(0.5, "#c86"); g.addColorStop(1, "#2a6");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 160; i++) { x.fillStyle = `hsla(${r() * 360},60%,${30 + r() * 50}%,.5)`; x.beginPath(); x.arc(r() * w, r() * h, 20 + r() * w / 8, 0, 7); x.fill(); }
    const d = x.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) { const n = (r() - 0.5) * grain; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
    x.putImageData(d, 0, 0);
    const blob: Blob = await new Promise((ok) => c.toBlob((b) => ok(b!), "image/jpeg", q));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, [w, h, q, grain] as const);
  return Buffer.from(b64, "base64");
}
async function addPhoto(page: Page, slot: string, buf: Buffer, name = "photo.jpg") {
  const has = await page.getByTestId(`slot-${slot}-replace`).count();
  await page.getByTestId(`slot-${slot}-${has ? "replace" : "add"}`).setInputFiles({ name, mimeType: "image/jpeg", buffer: buf });
  await expect(page.getByTestId(`slot-${slot}-note`)).toContainText("→", { timeout: 30_000 });
}
async function open(page: Page, sec: string) {
  const s = page.getByTestId(`sec-${sec}`);
  if ((await s.getAttribute("data-open")) !== "1") await s.getByRole("button").first().click();
}

/** PNG width/height from the IHDR chunk; JPEG from the first SOF marker. */
function size(buf: Buffer): { w: number; h: number } {
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  return { w: 0, h: 0 };
}

test("the page offers all 14 categories and five different designs, inside the Invitation Studio", async ({ page }) => {
  await page.goto("/invitations/");
  await page.getByTestId("studio-business").click();
  await expect(page).toHaveURL(/\/invitations\/business\/$/);
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await expect(page.locator('[data-testid^="cat-"]')).toHaveCount(14);
  await expect(page.getByTestId("biz-design")).toHaveCount(5);
  // Each design draws, and no two look alike.
  const pics = await Promise.all(TEMPLATES.map(async (t) => {
    const c = page.getByTestId(`biz-design-canvas-${t}`);
    await expect.poll(async () => Number(await c.getAttribute("data-render"))).toBeGreaterThan(0);
    expect(await c.getAttribute("data-overflow"), t).toBe("0");
    return c.evaluate((el: HTMLCanvasElement) => el.toDataURL("image/png"));
  }));
  expect(new Set(pics).size).toBe(5);
  // A category puts its best designs first and changes the sample wording.
  await page.getByTestId("cat-launch").click();
  await expect(page.getByRole("heading", { name: /Product Launches/ })).toBeVisible();
});

test("a design opens a real editor: typing updates the card, and the draft survives a reload", async ({ page }) => {
  const id = await newDraft(page, "biz-infinity-night");
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  const before = await rendered(page);
  await page.getByTestId("f-event-title").fill("Diamond Club Meet");
  await rendered(page, before);
  expect((await stored(page, id)).event.title).toBe("Diamond Club Meet");
  await expect(page.getByTestId("biz-title")).toHaveText("Diamond Club Meet");
  await page.reload();
  await rendered(page);
  await expect(page.getByTestId("f-event-title")).toHaveValue("Diamond Club Meet");
  await expect(page.getByTestId("biz-saved")).toContainText("Saved on this phone");
});

test("empty fields disappear and the layout re-arranges (people, extras, everything empty)", async ({ page }) => {
  const id = await newDraft(page);
  expect(await elements(page)).toEqual(expect.arrayContaining(["title", "greeting", "speaker", "chief", "host", "details"]));
  await open(page, "people");
  await page.getByTestId("f-chief-name").fill("");
  await page.getByTestId("f-chief-role").fill("");
  await page.getByTestId("f-chief-org").fill("");
  await expect.poll(() => elements(page)).not.toContain("chief");
  expect(await elements(page)).toContain("speaker");
  await page.getByTestId("f-speaker-name").fill("");
  await page.getByTestId("f-speaker-role").fill("");
  await page.getByTestId("f-speaker-org").fill("");
  await expect.poll(() => elements(page)).not.toContain("speaker");
  // Every optional field empty: still a finished card, nothing spilling out.
  await patch(page, id, `for (const s of ["recipient","venue","host","speaker","chief","more"]) for (const k in d[s]) if (typeof d[s][k] === "string") d[s][k] = "";
    for (const k in d.event) if (k !== "title") d.event[k] = ""; d.extra.caption = "";`);
  expect(await attr(page, "data-overflow")).toBe("0");
  expect(await elements(page)).toEqual(expect.arrayContaining(["title"]));
  expect(await elements(page)).not.toContain("details");
});

test("all five designs fit full and very long content, portrait and landscape, without spilling", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "layout is the same on desktop");
  test.setTimeout(120_000);
  const id = await newDraft(page);
  const long = `d.event.title = "International Leadership & Entrepreneurship Excellence Summit 2027";
    d.event.purpose = "An evening of growth, learning, recognition and celebration with the leaders who built this community across twelve states.";
    d.venue.name = "The Grand Imperial Ballroom, Hotel Aurum Palace & Convention Centre"; d.venue.address = "Plot 12-B, Residency Road, Near Old Railway Over-Bridge"; d.venue.city = "Jaipur, Rajasthan";
    d.venue.about = "Valet parking available at the main porch"; d.venue.map = "https://maps.app.goo.gl/abc123";
    d.speaker.org = "Founder, Growth Academy International"; d.chief.org = "Chairman, Malhotra Group of Industries";
    d.more.notes = "Please carry your invitation card and a photo ID. Entry closes 15 minutes after the start.";
    d.more.message = "We look forward to welcoming you."; d.recipient.message = "It would be an honour to have you with us for this special evening.";`;
  for (const tpl of TEMPLATES) for (const format of ["portrait", "landscape"]) {
    await patch(page, id, `d.template = "${tpl}"; d.format = "${format}"; ${long}`);
    await expect(page.getByTestId("biz-canvas")).toHaveAttribute("data-template", tpl);
    expect(await attr(page, "data-overflow"), `${tpl} ${format}`).toBe("0");
    expect(Number(await attr(page, "data-fit")), `${tpl} ${format} text size`).toBeGreaterThan(0.7);
  }
  // Hindi content draws too.
  await patch(page, id, `d.template = "biz-leadership"; d.format = "portrait"; d.style.labels = "hi"; d.event.title = "वार्षिक नेतृत्व सम्मेलन"; d.recipient.name = "श्री अर्जुन मेहता"; d.recipient.greeting = "आदरणीय";`);
  expect(await attr(page, "data-overflow")).toBe("0");
});

test("photos: smart layout, crop, replace and remove; big photos shrink to under 200 KB", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "photo work is the same on desktop");
  test.setTimeout(150_000);
  const id = await newDraft(page, "biz-signature-rose");
  expect(await elements(page)).not.toContain("venuePhoto");
  await open(page, "venue");
  await addPhoto(page, "venue", await photo(page, 2400, 1600, 0.92));
  await expect.poll(() => elements(page)).toContain("venuePhoto");
  await expect(page.getByTestId("slot-venue-note")).toContainText(/KB · \d+% smaller · \d+×\d+ · (WEBP|JPEG)/);
  // Only the speaker has a photo: one portrait, no empty circle for the chief guest.
  await open(page, "people");
  await addPhoto(page, "speaker", await photo(page, 1200, 1500, 0.9));
  const d1 = await stored(page, id);
  expect(d1.speaker.photo.id).toMatch(/^[a-f0-9]{8,64}$/);
  expect(d1.chief.photo).toBeUndefined();
  // Crop & position is saved with the draft.
  await page.getByTestId("slot-speaker-crop").click();
  await page.getByTestId("crop-zoom").fill("1.8");
  const box = (await page.getByTestId("crop-canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 30, { steps: 5 }); await page.mouse.up();
  await page.getByTestId("crop-done").click();
  await expect.poll(async () => (await stored(page, id)).speaker.photo.crop.zoom).toBeCloseTo(1.8, 1);
  // The same photo twice is stored once.
  await addPhoto(page, "chief", await photo(page, 1200, 1500, 0.9));
  const d2 = await stored(page, id);
  expect(d2.chief.photo.id).toBe(d2.speaker.photo.id);
  // Remove.
  await page.getByTestId("slot-chief-remove").click();
  await expect.poll(async () => (await stored(page, id)).chief.photo).toBeUndefined();
  // Photos stay after a reload (IndexedDB) and the card still shows them.
  await page.reload(); await rendered(page);
  await expect.poll(() => elements(page)).toContain("venuePhoto");

  // 2, 5 and 10 MB photos: never bigger than the slot, never over 200 KB, and never enlarged.
  await open(page, "more");
  for (const [w, h, mb] of [[3000, 2000, 2], [4600, 3100, 5], [6400, 4300, 10]] as const) {
    const big = await photo(page, w, h, 0.97, 60);
    expect(big.length, `${mb} MB test photo`).toBeGreaterThan(mb * 0.8 * 1024 * 1024);
    await addPhoto(page, "extra", big, `big-${mb}mb.jpg`);
    const note = await page.getByTestId("slot-extra-note").innerText();
    const [, kb, ow, oh] = note.match(/→ (\d+) KB · \d+% smaller · (\d+)×(\d+)/) ?? [];
    expect(Number(kb), `${mb} MB → ${note}`).toBeLessThanOrEqual(200);
    // Kept just big enough to cover the 1200×900 frame (the extra edge lets the person move the photo in the frame).
    expect(Math.min(Number(ow) / 1200, Number(oh) / 900), note).toBeCloseTo(1, 2);
  }
  await addPhoto(page, "extra", await photo(page, 400, 300, 0.9), "small.jpg");
  await expect(page.getByTestId("slot-extra-note")).toContainText("400×300");
  // Not a photo: a clear message, nothing saved.
  await page.getByTestId("slot-extra-replace").setInputFiles({ name: "notes.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not really a picture") });
  await expect(page.getByTestId("slot-extra-error")).toBeVisible();
});

test("tap the card to edit; undo, redo, design switch and reset keep the person's text", async ({ page }) => {
  const id = await newDraft(page, "biz-royal-black");
  // Tap the title on the canvas: the title field opens and is focused.
  const boxes = JSON.parse((await attr(page, "data-boxes"))!) as [string, number, number, number, number][];
  const t = boxes.find((b) => b[0] === "title")!;
  const c = (await page.getByTestId("biz-canvas").boundingBox())!;
  const fmt = (await attr(page, "data-format")) === "portrait" ? { w: 1080, h: 1350 } : { w: 1350, h: 1080 };
  await page.mouse.click(c.x + ((t[1] + t[3] / 2) / fmt.w) * c.width, c.y + ((t[2] + t[4] / 2) / fmt.h) * c.height);
  await expect(page.getByTestId("biz-selected")).toContainText("Title");
  await expect(page.getByTestId("biz-selection")).toBeVisible();
  await expect(page.getByTestId("f-event-title")).toBeFocused();

  const original = await page.getByTestId("f-event-title").inputValue();
  await page.getByTestId("f-event-title").fill("Board Meet");
  await expect(page.getByTestId("biz-undo")).toBeEnabled();
  await page.getByTestId("biz-undo").click();
  await expect(page.getByTestId("f-event-title")).toHaveValue(original);
  await page.getByTestId("biz-redo").click();
  await expect(page.getByTestId("f-event-title")).toHaveValue("Board Meet");

  // Another design: same words, that design's own look.
  await page.getByTestId("tab-design").click();
  await page.getByTestId("tpl-biz-himalayan-luxe").click();
  await expect(page.getByTestId("biz-canvas")).toHaveAttribute("data-template", "biz-himalayan-luxe");
  await expect(page.getByTestId("biz-title")).toHaveText("Board Meet");
  await page.getByTestId("format-landscape").click();
  await expect(page.getByTestId("biz-canvas")).toHaveAttribute("data-format", "landscape");
  await page.getByTestId("biz-undo").click();
  await expect(page.getByTestId("biz-canvas")).toHaveAttribute("data-format", "portrait");
  expect((await stored(page, id)).template).toBe("biz-himalayan-luxe");

  // Pro mode: text styles, then reset the design.
  await page.getByTestId("mode-pro").click();
  await page.getByTestId("tab-text").click();
  await page.getByTestId("target-title").click();
  await page.getByTestId("size-up").click();
  await page.getByTestId("font-playfair").click();
  await expect.poll(async () => (await stored(page, id)).style.text.title).toEqual(expect.objectContaining({ size: 1, font: "playfair" }));
  await page.getByTestId("tab-design").click();
  await page.getByTestId("reset-design").click();
  await page.getByTestId("reset-design-ok").click();
  await expect.poll(async () => (await stored(page, id)).style.text.title).toBeUndefined();
  expect((await stored(page, id)).event.title).toBe("Board Meet");
  // The mode is remembered.
  await page.reload(); await rendered(page);
  await expect(page.getByTestId("tab-text")).toBeVisible();
});

test("downloads: PNG, JPG and a one-page PDF at the right size, matching the preview", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "files are the same on desktop");
  test.setTimeout(90_000);
  const id = await newDraft(page, "biz-leadership");
  await patch(page, id, `d.venue.map = "https://maps.app.goo.gl/abc123"; d.recipient.name = "Ms. Kavya Iyer"; d.host.name = "Rohan Gupta"; d.speaker.name = "Dr. Meera Nair"; d.chief.name = "Shri Anil Joshi"; d.venue.name = "Hotel Rambagh"`);
  await page.getByTestId("biz-export").click();
  await expect(page.getByTestId("export-samples")).toHaveCount(0);
  const get = async (kind: string) => {
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId(`export-${kind}`).click()]);
    await expect(page.getByTestId("export-made")).toBeVisible();
    return { name: dl.suggestedFilename(), buf: readFileSync((await dl.path())!) };
  };
  const png = await get("png");
  expect(png.name).toMatch(/\.png$/);
  expect(size(png.buf)).toEqual({ w: 2160, h: 2700 });
  const jpg = await get("jpg");
  expect(jpg.buf.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
  expect(size(jpg.buf)).toEqual({ w: 1620, h: 2025 });
  const pdf = await get("pdf");
  const text = pdf.buf.toString("latin1");
  expect(text.startsWith("%PDF-")).toBe(true);
  expect(text).toContain("/MediaBox [0 0 576 720]");
  expect(text).toContain("/URI (https://maps.app.goo.gl/abc123)");
  expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  expect((await stored(page, id)).history.map((h: { what: string }) => h.what)).toEqual(expect.arrayContaining(["Downloaded PNG"]));

  // The download is the preview, drawn sharper: shrink it and compare pixels.
  const diff = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const prev = document.querySelector<HTMLCanvasElement>('[data-testid="biz-canvas"]')!;
    const c = document.createElement("canvas"); c.width = prev.width; c.height = prev.height;
    const x = c.getContext("2d")!; x.drawImage(img, 0, 0, c.width, c.height);
    const a = x.getImageData(0, 0, c.width, c.height).data, b = prev.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let sum = 0; for (let i = 0; i < a.length; i += 4) sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    return sum / (a.length / 4) / 3;
  }, png.buf.toString("base64"));
  expect(diff).toBeLessThan(8);
});

test("WhatsApp share: hands the picture to the share menu and never claims it was delivered", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shared: { name: string; type: string; text?: string }[] };
    w.shared = [];
    Object.assign(navigator, {
      canShare: (d: ShareData) => !!d.files?.length,
      share: async (d: ShareData) => { w.shared.push({ name: d.files![0].name, type: d.files![0].type, text: d.text }); },
    });
  });
  await newDraft(page, "biz-himalayan-luxe");
  await page.getByTestId("biz-export").click();
  await page.getByTestId("export-share").click();
  await expect(page.getByTestId("export-made")).toContainText("can't see whether the message was sent");
  await expect(page.getByTestId("export-made")).not.toContainText(/delivered|sent successfully/i);
  const shared = await page.evaluate(() => (window as unknown as { shared: { type: string; text: string }[] }).shared);
  expect(shared).toHaveLength(1);
  expect(shared[0].type).toBe("image/jpeg");
  expect(shared[0].text).toContain("Success Meet 2027");
});

test("WhatsApp share without file sharing: saves the picture and opens WhatsApp, honestly worded", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "same on desktop");
  await page.addInitScript(() => {
    Object.assign(navigator, { canShare: undefined, share: undefined });
    const w = window as unknown as { opened: string[] };
    w.opened = [];
    window.open = ((u: string) => { w.opened.push(u); return null; }) as typeof window.open;
  });
  await newDraft(page);
  await page.getByTestId("biz-export").click();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-share").click()]);
  expect(dl.suggestedFilename()).toMatch(/\.jpg$/);
  await expect(page.getByTestId("export-made")).toContainText("attach the picture");
  expect(await page.evaluate(() => (window as unknown as { opened: string[] }).opened[0])).toMatch(/^https:\/\/wa\.me\/\?text=/);
});

test("payment details and a bad map link block downloads with a clear message", async ({ page }) => {
  await newDraft(page);
  await open(page, "more");
  await page.getByTestId("f-more-notes").fill("Pay entry fee to raj@okaxis");
  await expect(page.getByTestId("biz-problems")).toContainText("Payment details");
  await page.getByTestId("biz-export").click();
  await expect(page.getByTestId("export-blocked")).toBeVisible();
  for (const k of ["share", "png", "jpg", "pdf"]) await expect(page.getByTestId(`export-${k}`)).toBeDisabled();
  await page.getByTestId("export-sheet-close").click();
  await page.getByTestId("f-more-notes").fill("Entry with invitation only");
  await open(page, "venue");
  await page.getByTestId("f-venue-map").fill("javascript:alert(1)");
  await expect(page.getByTestId("biz-problems")).toContainText("https://");
  await page.getByTestId("f-venue-map").fill("");
  await expect(page.getByTestId("biz-problems")).toHaveCount(0);
});

test("previews: portrait, landscape, on a phone and full size", async ({ page }) => {
  await newDraft(page, "biz-infinity-night");
  await page.getByTestId("biz-preview").click();
  for (const v of ["portrait", "landscape"]) {
    await page.getByTestId(`pv-${v}`).click();
    await expect(page.getByTestId("pv-canvas")).toHaveAttribute("data-format", v);
    expect(await page.getByTestId("pv-canvas").getAttribute("data-overflow")).toBe("0");
  }
  await page.getByTestId("pv-phone").click();
  await expect(page.getByTestId("pv-phone-canvas")).toBeVisible();
  await page.getByTestId("pv-full").click();
  await expect(page.getByTestId("pv-full-canvas")).toHaveJSProperty("width", 2160);
  await page.getByTestId("pv-landscape").click();
  await page.getByTestId("pv-use").click();
  await expect(page.getByTestId("biz-canvas")).toHaveAttribute("data-format", "landscape");
});

test("my business invitations: listed with a picture, duplicate and delete (with a question first)", async ({ page }) => {
  await newDraft(page, "biz-royal-black");
  await page.getByTestId("f-event-title").fill("Partners Evening");
  await expect(page.getByTestId("biz-saved")).toContainText("Saved");
  await page.waitForTimeout(1800); // the small picture is saved shortly after the last change
  await page.goto("/invitations/business/");
  await expect(page.getByTestId("biz-draft")).toHaveCount(1);
  await expect(page.getByTestId("biz-draft")).toContainText("Partners Evening");
  await expect(page.getByTestId("biz-draft").locator("img")).toBeVisible();
  await page.getByTestId("biz-draft-dup").click();
  await expect(page.getByTestId("biz-draft")).toHaveCount(2);
  await page.getByTestId("biz-draft-del").first().click();
  await expect(page.getByTestId("biz-draft-del-ask")).toContainText("can't be undone");
  await page.getByTestId("biz-draft-del-ok").click();
  await expect(page.getByTestId("biz-draft")).toHaveCount(1);
});

test("editor and page fit a 360px phone: no sideways scroll, big enough buttons", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone width");
  await page.setViewportSize({ width: 360, height: 760 });
  await newDraft(page);
  for (const tab of ["content", "design"]) {
    await page.getByTestId(`tab-${tab}`).click();
    if (tab === "content") for (const s of ["guest", "venue", "people", "host", "more"]) await open(page, s);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  for (const b of ["biz-undo", "biz-redo", "biz-preview", "biz-export"]) {
    const r = (await page.getByTestId(b).boundingBox())!;
    expect(r.height, b).toBeGreaterThanOrEqual(44);
  }
  await page.goto("/invitations/business/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("a missing invitation shows a clear message", async ({ page }) => {
  await page.goto("/invitations/business/edit/?id=biz-nothere1");
  await expect(page.getByTestId("biz-missing")).toBeVisible();
});

test.describe("live site", () => {
  test.use({ baseURL: "http://localhost:4174" });
  const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
  const ME = "22222222-2222-2222-2222-222222222222";

  test.beforeEach(async ({ page }) => {
    // Nothing reaches the real project.
    await page.route(`${SB}/**`, (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "[]" }));
  });

  test("signed out: designs are visible, making one asks to sign in first", async ({ page }) => {
    await page.goto("/invitations/business/");
    await expect(page.getByTestId("biz-signin-note")).toBeVisible();
    await page.getByTestId("biz-use-biz-leadership").click();
    await expect(page).toHaveURL(/\/login\/\?next=/);
    expect(decodeURIComponent(page.url())).toContain("/invitations/business/?use=biz-leadership&cat=");
    await page.goto("/invitations/business/edit/?id=biz-abcd1234");
    await expect(page.getByTestId("biz-signin")).toBeVisible();
  });

  test("signed in: the chosen design opens, and drafts belong to that account", async ({ page }) => {
    await page.addInitScript((uid) => {
      localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "owner@example.com" } }));
    }, ME);
    // Coming back from sign-in with the design picked before.
    await page.goto("/invitations/business/?use=biz-leadership&cat=seminar");
    await expect(page.getByTestId("biz-editor")).toBeVisible();
    await expect(page.getByTestId("biz-canvas")).toHaveAttribute("data-template", "biz-leadership");
    await expect(page.getByTestId("real-banner")).toBeVisible();
    await page.getByTestId("f-event-title").fill("Growth Seminar");
    // Live site: saved to the DILO account too (step 3; this fake account accepts nothing, so it keeps trying).
    await expect(page.getByTestId("biz-saved")).toContainText("to your account");
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("dilo-biz:")));
    expect(keys).toEqual([`dilo-biz:${"22222222-2222-2222-2222-222222222222"}`]);
  });
});
