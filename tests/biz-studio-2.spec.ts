import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { crc32 } from "node:zlib";

// Business Invitation Studio, step 2 (founder decision T26): invitation numbers, the amount (information only),
// many guests from one design (each with their own copy and a number that never changes), download-all ZIP,
// and the My business invitations dashboard. Runs on the phone build (drafts on the device).

const KEY = "dilo-biz:demo";

async function newDraft(page: Page, tpl = "biz-signature-rose") {
  await page.goto("/invitations/business/");
  await page.getByTestId(`biz-use-${tpl}`).click();
  await expect(page.getByTestId("biz-editor")).toBeVisible();
  await rendered(page);
  return new URL(page.url()).searchParams.get("id")!;
}
async function rendered(page: Page, after = 0) {
  const c = page.getByTestId("biz-canvas");
  await expect.poll(async () => Number(await c.getAttribute("data-render"))).toBeGreaterThan(after);
  return Number(await c.getAttribute("data-render"));
}
const canvas = (page: Page) => page.getByTestId("biz-canvas");
async function stored(page: Page, id: string) {
  await expect(page.getByTestId("biz-saved")).not.toHaveText("Saving…");
  return page.evaluate(([k, i]) => (JSON.parse(localStorage.getItem(k) || "[]") as { id: string }[]).find((d) => d.id === i), [KEY, id] as const) as Promise<Record<string, any>>; // eslint-disable-line @typescript-eslint/no-explicit-any
}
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
async function addGuests(page: Page, names: string[]) {
  await page.getByTestId("tab-guests").click();
  await page.getByTestId("guest-paste-open").click();
  await page.getByTestId("guest-paste").fill(names.join("\n"));
  await page.getByTestId("guest-paste-add").click();
  await expect(page.getByTestId("guest-row")).toHaveCount(names.length);
}
function fakeShare(page: Page) {
  return page.addInitScript(() => {
    const w = window as unknown as { shared: { name: string; type: string; text?: string }[] };
    w.shared = [];
    Object.assign(navigator, {
      canShare: (d: ShareData) => !!d.files?.length,
      share: async (d: ShareData) => { w.shared.push({ name: d.files![0].name, type: d.files![0].type, text: d.text }); },
    });
  });
}

/** Reads a stored (no compression) ZIP: names and data from the central directory, checked against the CRC. */
function unzip(buf: Buffer): { name: string; data: Buffer }[] {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  expect(eocd).toBeGreaterThan(0);
  const count = buf.readUInt16LE(eocd + 10), cdAt = buf.readUInt32LE(eocd + 16);
  const out: { name: string; data: Buffer }[] = [];
  let p = cdAt;
  for (let i = 0; i < count; i++) {
    expect(buf.readUInt32LE(p)).toBe(0x02014b50);
    expect(buf.readUInt16LE(p + 8) & 0x0800).toBe(0x0800); // UTF-8 names
    const crc = buf.readUInt32LE(p + 16), size = buf.readUInt32LE(p + 20), nlen = buf.readUInt16LE(p + 28), at = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString("utf8");
    expect(buf.readUInt32LE(at)).toBe(0x04034b50);
    const start = at + 30 + buf.readUInt16LE(at + 26);
    const data = buf.subarray(start, start + size);
    expect(crc32(data) >>> 0, name).toBe(crc);
    out.push({ name, data });
    p += 46 + nlen;
  }
  return out;
}

test("numbering: turned on, it shows on the card, follows the wording and first number, and moves corners", async ({ page }) => {
  const id = await newDraft(page);
  await expect(canvas(page)).toHaveAttribute("data-number", "");
  await page.getByTestId("tab-guests").click();
  await page.getByTestId("num-on").check();
  await expect(canvas(page)).toHaveAttribute("data-number", "INVITE NO. 001");
  await expect.poll(async () => (await canvas(page).getAttribute("data-elements"))!.split(" ")).toContain("number");
  await page.getByTestId("num-fmt-VIP PASS {n}").click();
  await page.getByTestId("num-start").fill("101");
  await expect(canvas(page)).toHaveAttribute("data-number", "VIP PASS 101");
  await expect(page.getByTestId("num-example")).toContainText("VIP PASS 101");
  await page.getByTestId("num-format").fill("निमंत्रण क्रमांक {n}");
  await expect(canvas(page)).toHaveAttribute("data-number", "निमंत्रण क्रमांक 101");
  await page.getByTestId("num-pos-bottom-left").click();
  await expect.poll(async () => (await stored(page, id)).numbering).toMatchObject({ on: true, start: 101, format: "निमंत्रण क्रमांक {n}", position: "bottom-left" });
  // Fits every design without pushing anything off the card.
  for (const t of ["biz-infinity-night", "biz-royal-black", "biz-himalayan-luxe", "biz-leadership"]) {
    await page.getByTestId("tab-design").click();
    const before = Number(await canvas(page).getAttribute("data-render"));
    await page.getByTestId(`tpl-${t}`).click();
    await rendered(page, before);
    await expect(canvas(page)).toHaveAttribute("data-overflow", "0");
  }
});

test("amount: information only, Indian digit grouping, digits only, and payment words are refused", async ({ page }) => {
  const id = await newDraft(page);
  await page.getByTestId("sec-amount").getByRole("button").first().click();
  await expect(page.getByTestId("amount-note")).toContainText("does not collect, receive or check any payment");
  await page.getByTestId("f-amount-value").fill("250000");
  await expect.poll(async () => (await canvas(page).getAttribute("data-elements"))!.split(" ")).toContain("amount");
  await expect.poll(async () => (await stored(page, id)).amount.value).toBe("250000");
  await page.getByTestId("f-amount-value").fill("2,50,000");
  await expect(page.getByTestId("biz-problems")).toBeVisible();
  await page.getByTestId("f-amount-value").fill("1500");
  await page.getByTestId("f-amount-label").fill("Amount paid");
  await expect(page.getByTestId("biz-problems")).toContainText(/paid|payment/i);
  await page.getByTestId("f-amount-label").fill("Entry contribution");
  await expect(page.getByTestId("biz-problems")).toHaveCount(0);
  // Tapping the amount on the card opens its section.
  await page.getByTestId("tab-design").click();
  const boxes = JSON.parse((await canvas(page).getAttribute("data-boxes"))!) as [string, number, number, number, number][];
  const [, ax, ay, aw, ah] = boxes.find((b) => b[0] === "amount")!;
  const a = { x: ax, y: ay, w: aw, h: ah };
  const r = (await canvas(page).boundingBox())!;
  const W = 1080;
  await page.mouse.click(r.x + ((a.x + a.w / 2) / W) * r.width, r.y + ((a.y + a.h / 2) / W) * r.width);
  await expect(page.getByTestId("tab-content")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("sec-amount")).toHaveAttribute("data-open", "1");
});

test("guests: one per line or many at once; each copy has its own name and number", async ({ page }) => {
  const id = await newDraft(page, "biz-leadership");
  await page.getByTestId("tab-guests").click();
  await page.getByTestId("num-on").check();
  await page.getByTestId("guest-name").fill("Mr. Arjun Mehta");
  await page.getByTestId("guest-add").click();
  await expect(page.getByTestId("guest-row")).toHaveCount(1);
  await page.getByTestId("guest-paste-open").click();
  await page.getByTestId("guest-paste").fill("Ms. Kavya Iyer | Looking forward to seeing you\n\n  श्री राजेश शर्मा  \nDr. Sana Khan");
  await page.getByTestId("guest-paste-add").click();
  await expect(page.getByTestId("guest-result")).toContainText("Added 3 guests");
  await expect(page.getByTestId("guest-row-name")).toHaveText(["Mr. Arjun Mehta", "Ms. Kavya Iyer", "श्री राजेश शर्मा", "Dr. Sana Khan"]);
  await expect(page.getByTestId("guest-number")).toHaveText(["INVITE NO. 001", "INVITE NO. 002", "INVITE NO. 003", "INVITE NO. 004"]);
  await expect.poll(async () => (await stored(page, id)).recipients.length).toBe(4);
  const d = await stored(page, id);
  expect(d.recipients.map((r: { seq: number }) => r.seq)).toEqual([1, 2, 3, 4]);
  expect(d.recipients[1].message).toBe("Looking forward to seeing you");

  // Viewing a guest's copy draws their name and number on the card.
  await page.getByTestId("guest-view").nth(2).click();
  await expect(canvas(page)).toHaveAttribute("data-who", "श्री राजेश शर्मा");
  await expect(canvas(page)).toHaveAttribute("data-number", "INVITE NO. 003");
  await expect(page.getByTestId("biz-viewing")).toContainText("श्री राजेश शर्मा");
  await page.getByTestId("biz-viewing-main").click();
  await expect(canvas(page)).toHaveAttribute("data-who", "");

  // A guest's own greeting, message and number.
  await page.getByTestId("guest-edit").first().click();
  await page.getByTestId("guest-edit-greeting").fill("Respected");
  await page.getByTestId("guest-edit-number").fill("A-17");
  await page.getByTestId("guest-view").first().click();
  await expect(canvas(page)).toHaveAttribute("data-number", "INVITE NO. A-17");
  await expect.poll(async () => (await stored(page, id)).recipients[0]).toMatchObject({ greeting: "Respected", number: "A-17" });
});

test("removing a guest never changes anyone else's number; renumbering asks first", async ({ page }) => {
  const id = await newDraft(page);
  await page.getByTestId("tab-guests").click();
  await page.getByTestId("num-on").check();
  await addGuests(page, ["Guest One", "Guest Two", "Guest Three"]);
  await page.getByTestId("guest-remove").nth(1).click();
  await page.getByTestId("guest-remove-ok").click();
  await expect(page.getByTestId("guest-row-name")).toHaveText(["Guest One", "Guest Three"]);
  await expect(page.getByTestId("guest-number")).toHaveText(["INVITE NO. 001", "INVITE NO. 003"]);
  // A new guest gets the next number, not the gap.
  await page.getByTestId("guest-name").fill("Guest Four");
  await page.getByTestId("guest-add").click();
  await expect(page.getByTestId("guest-number")).toHaveText(["INVITE NO. 001", "INVITE NO. 003", "INVITE NO. 004"]);
  await page.getByTestId("guest-renumber").click();
  await expect(page.getByRole("alertdialog")).toContainText("numbers they have will no longer match");
  await page.getByTestId("guest-renumber-ok").click();
  await expect(page.getByTestId("guest-number")).toHaveText(["INVITE NO. 001", "INVITE NO. 002", "INVITE NO. 003"]);
  await expect.poll(async () => (await stored(page, id)).recipients.map((r: { seq: number }) => r.seq)).toEqual([1, 2, 3]);
  // Undo brings the old numbers back.
  await page.getByTestId("biz-undo").click();
  await expect(page.getByTestId("guest-number")).toHaveText(["INVITE NO. 001", "INVITE NO. 003", "INVITE NO. 004"]);
});

test("a guest's share hands their own copy to the share menu and marks only 'share opened'", async ({ page }) => {
  await fakeShare(page);
  const id = await newDraft(page, "biz-royal-black");
  await addGuests(page, ["Mr. Arjun Mehta", "Ms. Kavya Iyer"]);
  await page.getByTestId("guest-share").nth(1).click();
  await expect(page.getByTestId("guest-note")).toContainText("can't see whether the message was sent");
  await expect(page.getByTestId("guest-note")).not.toContainText(/delivered|sent successfully/i);
  await expect(page.getByTestId("guest-shared")).toHaveCount(1);
  const shared = await page.evaluate(() => (window as unknown as { shared: { name: string; type: string; text: string }[] }).shared);
  expect(shared).toHaveLength(1);
  expect(shared[0]).toMatchObject({ type: "image/jpeg" });
  expect(shared[0].name).toContain("kavya-iyer");
  expect(shared[0].text).toContain("for Ms. Kavya Iyer");
  await expect.poll(async () => (await stored(page, id)).history[0]?.what).toBe("Share opened for Ms. Kavya Iyer");
  const d = await stored(page, id);
  expect(d.recipients[0].sharedAt).toBeUndefined();
  expect(Date.parse(d.recipients[1].sharedAt)).toBeGreaterThan(Date.now() - 60_000);
  expect(d.history[0].what).toBe("Share opened for Ms. Kavya Iyer");
  // The filter shows who is still left, and the mark can be cleared.
  await page.getByTestId("guest-filter-unshared").click();
  await expect(page.getByTestId("guest-row-name")).toHaveText(["Mr. Arjun Mehta"]);
  await page.getByTestId("guest-filter-all").click();
  await page.getByTestId("guest-edit").nth(1).click();
  await page.getByTestId("guest-unshare").click();
  await expect(page.getByTestId("guest-shared")).toHaveCount(0);
});

test("the Download & share sheet works on the guest being viewed", async ({ page }) => {
  await fakeShare(page);
  const id = await newDraft(page);
  await addGuests(page, ["Mr. Arjun Mehta", "Ms. Kavya Iyer"]);
  await page.getByTestId("guest-view").first().click();
  await page.getByTestId("biz-export").click();
  await expect(page.getByTestId("export-for")).toContainText("Mr. Arjun Mehta");
  await page.getByTestId("export-share").click();
  await expect(page.getByTestId("export-made")).toContainText("can't see whether the message was sent");
  const shared = await page.evaluate(() => (window as unknown as { shared: { name: string }[] }).shared);
  expect(shared[0].name).toContain("arjun-mehta");
  await expect.poll(async () => (await stored(page, id)).recipients[0].sharedAt).toBeTruthy();
});

test("Download all: one ZIP with a real JPG per guest, named by number and name", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "files are the same on desktop");
  await newDraft(page, "biz-infinity-night");
  await page.getByTestId("tab-guests").click();
  await page.getByTestId("num-on").check();
  await addGuests(page, ["Mr. Arjun Mehta", "Ms. Kavya Iyer", "श्री राजेश शर्मा", "Mr. Arjun Mehta"]);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("guest-zip").click()]);
  expect(dl.suggestedFilename()).toBe("success-meet-2027-invitation-guests.zip");
  await expect(page.getByTestId("guest-zip-note")).toContainText("Saved 4 invitations");
  const files = unzip(readFileSync((await dl.path())!));
  expect(files.map((f) => f.name)).toEqual(["001-mr-arjun-mehta.jpg", "002-ms-kavya-iyer.jpg", "003-श्री-राजेश-शर्मा.jpg", "004-mr-arjun-mehta.jpg"]);
  for (const f of files) {
    expect([...f.data.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    // 1080 × 1350 from the JPEG's frame header.
    let i = 2, w = 0, h = 0;
    while (i < f.data.length) { const m = f.data[i + 1], len = f.data.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc2) { h = f.data.readUInt16BE(i + 5); w = f.data.readUInt16BE(i + 7); break; } i += 2 + len; }
    expect({ w, h }).toEqual({ w: 1080, h: 1350 });
  }
  // Each picture is a different copy.
  expect(new Set(files.map((f) => f.data.toString("base64"))).size).toBe(4);
});

test("payment details in a guest's name or message block sharing for everyone", async ({ page }) => {
  await newDraft(page);
  await addGuests(page, ["Mr. Arjun Mehta"]);
  await page.getByTestId("guest-edit").click();
  await page.getByTestId("guest-edit-message").fill("Send ₹500 to raj@okaxis");
  await expect(page.getByTestId("guest-row").getByRole("alert")).toContainText("Payment details");
  await expect(page.getByTestId("guest-share")).toBeDisabled();
  await expect(page.getByTestId("guest-zip")).toBeDisabled();
});

test("guests stop at 300, with a clear message", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "same on desktop");
  await newDraft(page);
  await page.getByTestId("tab-guests").click();
  await page.getByTestId("guest-paste-open").click();
  await page.getByTestId("guest-paste").fill(Array.from({ length: 305 }, (_, i) => `Guest ${i + 1}`).join("\n"));
  await page.getByTestId("guest-paste-add").click();
  await expect(page.getByTestId("guest-result")).toContainText("Added 300 guests. 5 not added");
  await expect(page.getByTestId("guest-count")).toContainText("300 of 300");
  await expect(page.getByTestId("guest-add")).toBeDisabled();
  await page.getByTestId("guest-search").fill("Guest 29");
  await expect(page.getByTestId("guest-row")).toHaveCount(11); // 29, 290–299
});

test("stored guests are checked on load: bad ids, numbers and dates are dropped", async ({ page }) => {
  const id = await newDraft(page);
  await patch(page, id, `d.recipients = [
    { id: "g-abcd1234", name: "Kept", seq: 4, sharedAt: "2026-12-01T10:00:00.000Z" },
    { id: "<script>", name: "Bad id" },
    { id: "g-efgh5678", name: "No seq", sharedAt: "yesterday" },
  ]; d.numbering.on = true;`);
  await page.getByTestId("tab-guests").click();
  await expect(page.getByTestId("guest-row-name")).toHaveText(["Kept", "No seq"]);
  await expect(page.getByTestId("guest-number")).toHaveText(["INVITE NO. 004", "INVITE NO. 002"]);
  await expect(page.getByTestId("guest-shared")).toHaveCount(1);
});

test("dashboard: stats, search, filters, sort, star, duplicate and delete", async ({ page }) => {
  const a = await newDraft(page, "biz-royal-black");
  const b = await newDraft(page, "biz-leadership");
  const c = await newDraft(page, "biz-himalayan-luxe");
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  await page.evaluate(([k, a, b, c, soon, later, past]) => {
    const list = JSON.parse(localStorage.getItem(k) || "[]");
    const set = (id: string, f: (d: any) => void) => f(list.find((x: { id: string }) => x.id === id)); // eslint-disable-line @typescript-eslint/no-explicit-any
    set(a, (d) => { d.event.title = "Dealer Meet Jaipur"; d.event.date = later; d.numbering.on = true; d.recipients = [{ id: "g-aaaa1111", name: "Rohan Gupta", seq: 1, sharedAt: new Date().toISOString() }, { id: "g-aaaa2222", name: "Meera Shah", seq: 2 }]; });
    set(b, (d) => { d.event.title = "Annual Leadership Summit"; d.event.date = soon; });
    set(c, (d) => { d.event.title = "Store Opening"; d.event.date = past; });
    localStorage.setItem(k, JSON.stringify(list));
  }, [KEY, a, b, c, day(3), day(40), day(-5)] as const);

  await page.goto("/invitations/business/");
  await page.getByTestId("biz-dashboard-link").click();
  await expect(page).toHaveURL(/\/invitations\/business\/mine\/$/);
  await expect(page.getByTestId("demo-banner")).toBeVisible();
  await expect(page.getByTestId("stat-invitations")).toHaveText("3");
  await expect(page.getByTestId("stat-upcoming-events")).toHaveText("2");
  await expect(page.getByTestId("stat-guests")).toHaveText("2");
  await expect(page.getByTestId("stat-share-opened")).toHaveText("1");
  const titles = page.getByTestId("biz-card-title");
  await expect(titles).toHaveText(["Store Opening", "Annual Leadership Summit", "Dealer Meet Jaipur"]);
  await expect(page.locator(`[data-id="${a}"]`).getByTestId("biz-card-guests")).toContainText("2 guests · INVITE NO. 001 – INVITE NO. 002 · share opened for 1");
  await expect(page.locator(`[data-id="${b}"]`).getByTestId("biz-card-date")).toContainText("In 3 days");
  await expect(page.locator(`[data-id="${c}"]`).getByTestId("biz-card-date")).toContainText("5 days ago");

  await page.getByTestId("biz-sort").selectOption("date");
  await expect(titles).toHaveText(["Annual Leadership Summit", "Dealer Meet Jaipur", "Store Opening"]);
  await page.getByTestId("biz-sort").selectOption("name");
  await expect(titles).toHaveText(["Annual Leadership Summit", "Dealer Meet Jaipur", "Store Opening"]);
  await page.getByTestId("biz-filter-past").click();
  await expect(titles).toHaveText(["Store Opening"]);
  await page.getByTestId("biz-filter-upcoming").click();
  await expect(titles).toHaveText(["Annual Leadership Summit", "Dealer Meet Jaipur"]);
  await page.getByTestId("biz-filter-all").click();
  // Search finds an invitation by a guest's name.
  await page.getByTestId("biz-search").fill("meera");
  await expect(titles).toHaveText(["Dealer Meet Jaipur"]);
  await page.getByTestId("biz-search").fill("nothing like this");
  await expect(page.getByTestId("biz-none")).toBeVisible();
  await page.getByTestId("biz-search").fill("");

  // Star: shown under Starred, and not counted as an edit.
  const before = await page.evaluate(([k, i]) => JSON.parse(localStorage.getItem(k)!).find((d: { id: string }) => d.id === i).updatedAt, [KEY, b] as const);
  await page.locator(`[data-id="${b}"]`).getByTestId("biz-card-fav").click();
  await page.getByTestId("biz-filter-fav").click();
  await expect(titles).toHaveText(["Annual Leadership Summit"]);
  const after = await page.evaluate(([k, i]) => JSON.parse(localStorage.getItem(k)!).find((d: { id: string }) => d.id === i), [KEY, b] as const);
  expect(after.favorite).toBe(true);
  expect(after.updatedAt).toBe(before);
  await page.getByTestId("biz-filter-all").click();

  await page.locator(`[data-id="${a}"]`).getByTestId("biz-card-dup").click();
  await expect(page.getByTestId("stat-invitations")).toHaveText("4");
  await expect(titles).toContainText(["Dealer Meet Jaipur (copy)"]);

  await page.locator(`[data-id="${c}"]`).getByTestId("biz-card-del").click();
  await expect(page.getByTestId("biz-card-del-ask")).toContainText("can't be undone");
  await page.getByTestId("biz-card-del-ok").click();
  await expect(page.getByTestId("stat-invitations")).toHaveText("3");
  await expect(titles).not.toContainText(["Store Opening"]);

  // The Guests button opens the editor on the Guests tab.
  await page.locator(`[data-id="${a}"]`).getByTestId("biz-card-guests-link").click();
  await expect(page.getByTestId("tab-guests")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("guest-row-name")).toHaveText(["Rohan Gupta", "Meera Shah"]);
});

test("dashboard with nothing yet points to the designs", async ({ page }) => {
  await page.goto("/invitations/business/mine/");
  await expect(page.getByTestId("biz-empty")).toBeVisible();
  await expect(page.getByTestId("stat-invitations")).toHaveText("0");
});

test("Guests tab and dashboard fit a 360px phone", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone width");
  await page.setViewportSize({ width: 360, height: 760 });
  await newDraft(page);
  await page.getByTestId("mode-pro").click();
  await expect(page.getByTestId("tab-text")).toBeVisible();
  await page.getByTestId("tab-guests").click();
  await page.getByTestId("num-on").check();
  await addGuests(page, ["Mr. Arjun Mehta", "Ms. Kavya Iyer"]);
  await page.getByTestId("guest-edit").first().click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  for (const b of ["guest-view", "guest-share", "guest-edit", "guest-remove"]) {
    expect((await page.getByTestId(b).first().boundingBox())!.height, b).toBeGreaterThanOrEqual(44);
  }
  await page.goto("/invitations/business/mine/");
  await expect(page.getByTestId("biz-card")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test.describe("live site", () => {
  test.use({ baseURL: "http://localhost:4174" });
  const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
  test.beforeEach(async ({ page }) => {
    await page.route(`${SB}/**`, (r) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "[]" }));
  });
  test("signed out, the dashboard asks to sign in and is not for search engines", async ({ page }) => {
    await page.goto("/invitations/business/mine/");
    await expect(page.getByTestId("biz-signin")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});
