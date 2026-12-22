import { expect, test, type Browser, type Page } from "@playwright/test";

// Business Invitation Studio, step 3: invitations saved in the DILO account, so they open on another phone.
// LIVE build (site/). Supabase is FAKED with an in-memory copy of migration 0020's rules
// (supabase/tests/80_business_0020.sql checks the real SQL); nothing reaches the real project.
test.use({ baseURL: "http://localhost:4174" });

const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const ME = "33333333-3333-3333-3333-333333333333";
const KEY = `dilo-biz:${ME}`;

type Row = { id: string; doc: Record<string, unknown>; rev: number; changed_at: string; deleted: boolean };
type File = { data: Buffer; type: string; created: string };
type Db = { rows: Row[]; files: Map<string, File>; calls: string[] };
/** One phone's network: offline, slow (ms per request), or losing the reply of the next save(s). */
type Net = { offline: boolean; delay: number; dropSave: number };
const newDb = (): Db => ({ rows: [], files: new Map(), calls: [] });
const newNet = (): Net => ({ offline: false, delay: 0, dropSave: 0 });
const UPI = /[a-z0-9._-]{2,}@[a-z]{2,}\b(?!\.[a-z0-9])/i;

async function fake(page: Page, db: Db, net: Net) {
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request();
    const path = new URL(r.url()).pathname;
    if (r.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (net.delay) await new Promise((ok) => setTimeout(ok, net.delay));
    if (net.offline) return route.abort("internetdisconnected");
    db.calls.push(`${r.method()} ${path}`);
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    const err = (message: string, status = 400) => json({ message }, status);
    // A signed link works without signing in (like the real Storage).
    const signed = path.match(/^\/storage\/v1\/object\/sign\/biz-media\/(.+)$/);
    if (signed && r.method() === "GET") {
      const f = db.files.get(decodeURIComponent(signed[1]));
      return f ? route.fulfill({ status: 200, contentType: f.type, headers: { "access-control-allow-origin": "*" }, body: f.data }) : json({ message: "Object not found" }, 400);
    }
    if (r.headers()["authorization"] !== "Bearer test-access") return json({ message: "JWT expired" }, 401);
    const a = () => (r.postData() ? r.postDataJSON() : {});
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];

    if (path === "/rest/v1/biz_invitations") return json(db.rows);
    if (rpc === "biz_save_invitation") {
      const { p_id, p_doc, p_rev, p_changed_at } = a();
      if (!/^biz-[a-z0-9]{4,30}$/.test(p_id) || p_doc?.id !== p_id || p_doc?.kind !== "biz") return err("This invitation could not be saved.");
      const text = JSON.stringify(p_doc);
      if (text.includes('"data:')) return err("Photos must be uploaded, not pasted into the invitation.");
      if (UPI.test(String(p_doc.more?.notes ?? ""))) return err("Payment details (UPI ID, bank account or payment link) are not allowed on DILO.");
      if (!Array.isArray(p_doc.recipients) || p_doc.recipients.length > 300) return err("An invitation can have up to 300 guests.");
      const cur = db.rows.find((x) => x.id === p_id);
      if ((!cur || cur.deleted) && db.rows.filter((x) => !x.deleted).length >= 20) return err("You can keep up to 20 business invitations in your account. Delete one first.");
      let saved = true;
      if (!cur) db.rows.push({ id: p_id, doc: p_doc, rev: p_rev, changed_at: p_changed_at, deleted: false });
      else if (cur.deleted && p_rev <= cur.rev) saved = false;
      else if (!cur.deleted && (cur.rev > p_rev || (cur.rev === p_rev && cur.changed_at >= p_changed_at))) saved = false;
      else Object.assign(cur, { doc: p_doc, rev: p_rev, changed_at: p_changed_at, deleted: false });
      // A bad network: the database saved it, but the reply never reaches the phone.
      if (net.dropSave > 0) { net.dropSave--; return route.abort("connectionreset"); }
      return json(saved);
    }
    if (rpc === "biz_delete_invitation") {
      const cur = db.rows.find((x) => x.id === a().p_id);
      if (cur) Object.assign(cur, { doc: {}, deleted: true, rev: Math.max(cur.rev, a().p_rev), changed_at: new Date().toISOString() });
      return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" }, body: "" });
    }

    if (path === "/storage/v1/object/list/biz-media") {
      const prefix = a().prefix as string;
      return json([...db.files].filter(([k]) => k.startsWith(prefix)).map(([k, f]) => ({ name: k.slice(prefix.length), created_at: f.created })));
    }
    if (path === "/storage/v1/object/sign/biz-media") {
      return json((a().paths as string[]).map((p) => ({ path: p, error: db.files.has(p) ? null : "not found", signedURL: db.files.has(p) ? `/object/sign/biz-media/${p}?token=t` : null })));
    }
    if (path === "/storage/v1/object/biz-media" && r.method() === "DELETE") {
      for (const p of a().prefixes as string[]) if (p.startsWith(`${ME}/`)) db.files.delete(p);
      return json([]);
    }
    const up = path.match(/^\/storage\/v1\/object\/biz-media\/(.+)$/);
    if (up && r.method() === "POST") {
      const key = decodeURIComponent(up[1]), h = r.headers(), body = r.postDataBuffer() ?? Buffer.alloc(0);
      // 0020: my own folder, photo hashes only, JPEG/WebP, 200 KB, 20 per person.
      if (!new RegExp(`^${ME}/[a-f0-9]{8,64}$`).test(key)) return json({ statusCode: "403", message: "new row violates row-level security policy" }, 400);
      if (!["image/jpeg", "image/webp"].includes(h["content-type"])) return json({ statusCode: "415", message: "mime type not supported" }, 400);
      if (body.length > 204800) return json({ statusCode: "413", message: "The object exceeded the maximum allowed size" }, 400);
      if (db.files.has(key)) return json({ statusCode: "409", message: "Duplicate" }, 400);
      if ([...db.files.keys()].filter((k) => k.startsWith(`${ME}/`)).length >= 20) return json({ statusCode: "403", message: "new row violates row-level security policy" }, 400);
      db.files.set(key, { data: body, type: h["content-type"], created: new Date().toISOString() });
      return json({ Key: key });
    }
    return r.method() === "GET" ? json([]) : json({});
  });
}

async function signIn(page: Page) {
  await page.addInitScript((uid) => {
    localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "owner@example.com" } }));
  }, ME);
}

/** Another phone: its own browser storage, the same account and the same (fake) database. */
async function otherPhone(browser: Browser, db: Db, net = newNet()) {
  const ctx = await browser.newContext({ storageState: "tests/fixtures/tours-seen.json", viewport: { width: 412, height: 860 } });
  const page = await ctx.newPage();
  await fake(page, db, net);
  await signIn(page);
  return { page, net, close: () => ctx.close() };
}

async function newInvitation(page: Page, title: string) {
  await page.goto("/invitations/business/?use=biz-leadership&cat=seminar");
  await expect(page.getByTestId("biz-editor")).toBeVisible();
  await page.getByTestId("f-event-title").fill(title);
  return new URL(page.url()).searchParams.get("id")!;
}
const savedInAccount = (page: Page) => expect(page.getByTestId("biz-saved")).toHaveText("Saved to your account", { timeout: 30_000 });
const active = (db: Db) => db.rows.filter((r) => !r.deleted);
const localList = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "[]") as { id: string; event: { title: string }; rev: number }[], KEY);

/** A photo made in the page (a gradient with shapes and grain, so it compresses like a real photo). */
async function photo(page: Page, w: number, h: number) {
  const b64 = await page.evaluate(async ([w, h]) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d")!;
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#335"); g.addColorStop(0.5, "#c86"); g.addColorStop(1, "#2a6");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 120; i++) { x.fillStyle = `hsla(${r() * 360},60%,${30 + r() * 50}%,.5)`; x.beginPath(); x.arc(r() * w, r() * h, 20 + r() * w / 8, 0, 7); x.fill(); }
    const blob: Blob = await new Promise((ok) => c.toBlob((b) => ok(b!), "image/jpeg", 0.95));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, [w, h] as const);
  return Buffer.from(b64, "base64");
}
async function open(page: Page, sec: string) {
  const s = page.getByTestId(`sec-${sec}`);
  if ((await s.getAttribute("data-open")) !== "1") await s.getByRole("button").first().click();
}
async function addVenuePhoto(page: Page) {
  await open(page, "venue");
  await page.getByTestId("slot-venue-add").setInputFiles({ name: "hall.jpg", mimeType: "image/jpeg", buffer: await photo(page, 2400, 1600) });
  await expect(page.getByTestId("slot-venue-note")).toContainText("→", { timeout: 30_000 });
}
async function addGuest(page: Page, name: string) {
  await page.getByTestId("guest-name").fill(name);
  await page.getByTestId("guest-add").click();
}

test("made on one phone, it opens on another phone with its guests and photo", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const db = newDb();
  await fake(page, db, newNet());
  await signIn(page);
  await newInvitation(page, "Growth Seminar 2027");
  await addVenuePhoto(page);
  await page.getByTestId("tab-guests").click();
  await addGuest(page, "Mr. Arjun Mehta");
  await addGuest(page, "श्रीमती सुनीता शर्मा");
  await savedInAccount(page);
  await expect.poll(() => active(db)[0]?.doc && (active(db)[0].doc.recipients as unknown[]).length).toBe(2);
  expect(active(db)).toHaveLength(1);
  expect((active(db)[0].doc.event as { title: string }).title).toBe("Growth Seminar 2027");
  // The photo went to my own private folder: one small file (≤ 200 KB), never inside the invitation itself.
  expect(db.files.size).toBe(1);
  const [key, file] = [...db.files][0];
  expect(key.startsWith(`${ME}/`)).toBe(true);
  expect(file.data.length).toBeLessThanOrEqual(200 * 1024);
  expect(["image/webp", "image/jpeg"]).toContain(file.type);
  expect(JSON.stringify(active(db)[0].doc)).not.toContain("data:");

  // The other phone: nothing on it yet. The dashboard brings the invitation, its guests, photo and a thumbnail.
  const b = await otherPhone(browser, db);
  await b.page.goto("/invitations/business/mine/");
  await expect(b.page.getByTestId("biz-card-title")).toHaveText("Growth Seminar 2027", { timeout: 30_000 });
  await expect(b.page.getByTestId("biz-card-guests")).toContainText("2 guests");
  await expect(b.page.getByTestId("biz-card-cloud")).toHaveAttribute("data-in-account", "yes");
  await expect(b.page.getByTestId("biz-sync")).toContainText("All saved in your DILO account");
  await expect(b.page.getByTestId("biz-card").locator("img")).toHaveCount(1);
  await b.page.getByTestId("biz-card-edit").click();
  await expect(b.page.getByTestId("biz-editor")).toBeVisible();
  await expect(b.page.getByTestId("biz-saved")).toHaveText("Saved to your account");
  await expect.poll(async () => (await b.page.getByTestId("biz-canvas").getAttribute("data-elements"))?.split(" ")).toContain("venuePhoto");
  await open(b.page, "venue");
  await expect(b.page.getByTestId("slot-venue-note")).toContainText("×");
  await b.page.getByTestId("tab-guests").click();
  await expect(b.page.getByTestId("guest-row-name")).toHaveText(["Mr. Arjun Mehta", "श्रीमती सुनीता शर्मा"]);
  await b.close();
});

test("a change on one phone reaches the other; deleting removes it everywhere, photos included", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const db = newDb();
  await fake(page, db, newNet());
  await signIn(page);
  const id = await newInvitation(page, "Board Meeting");
  await addVenuePhoto(page);
  await savedInAccount(page);

  const b = await otherPhone(browser, db);
  await b.page.goto(`/invitations/business/edit/?id=${id}`);
  await expect(b.page.getByTestId("f-event-title")).toHaveValue("Board Meeting", { timeout: 30_000 });
  await b.page.getByTestId("f-event-title").fill("Board Meeting · Q1");
  await savedInAccount(b.page);

  await page.goto("/invitations/business/mine/");
  await expect(page.getByTestId("biz-card-title")).toHaveText("Board Meeting · Q1", { timeout: 30_000 });
  await expect(page.getByTestId("biz-card")).toHaveCount(1);

  // Delete on phone A: the account keeps only a tombstone (guest names and details wiped at once).
  await page.getByTestId("biz-card-del").click();
  await expect(page.getByTestId("biz-card-del-ask")).toContainText("from your DILO account and from every phone");
  await page.getByTestId("biz-card-del-ok").click();
  await expect(page.getByTestId("biz-empty")).toBeVisible();
  await expect.poll(() => db.rows[0]?.deleted, { timeout: 30_000 }).toBe(true);
  expect(db.rows[0].doc).toEqual({});

  // Photo B: the invitation is gone there too. Its photo leaves the account (it is older than 15 minutes now).
  for (const f of db.files.values()) f.created = new Date(Date.now() - 3600_000).toISOString();
  await b.page.goto("/invitations/business/mine/");
  await expect(b.page.getByTestId("biz-empty")).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => db.files.size, { timeout: 30_000 }).toBe(0);
  expect(await localList(b.page)).toEqual([]);
  await b.close();
});

test("changed on two phones at once: both versions are kept, nothing is lost", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const db = newDb();
  await fake(page, db, newNet());
  await signIn(page);
  const id = await newInvitation(page, "Annual Meet");
  await savedInAccount(page);

  const b = await otherPhone(browser, db);
  await b.page.goto("/invitations/business/mine/");
  await expect(b.page.getByTestId("biz-card-title")).toHaveText("Annual Meet", { timeout: 30_000 });
  // Phone B loses its internet and keeps editing.
  b.net.offline = true;
  await b.page.getByTestId("biz-card-edit").click();
  await b.page.getByTestId("f-event-title").fill("Annual Meet · B");
  await expect(b.page.getByTestId("biz-saved")).toHaveText("Saved on this phone · goes to your account when you're online", { timeout: 30_000 });
  // Meanwhile phone A changes the same invitation.
  await page.getByTestId("f-event-title").fill("Annual Meet · A");
  await savedInAccount(page);

  // B is online again. The open invitation is never replaced under the person's fingers.
  b.net.offline = false;
  await b.page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(b.page.getByTestId("biz-cloud-note")).toContainText("also changed on another phone", { timeout: 30_000 });
  await expect(b.page.getByTestId("biz-saved")).toHaveText("Saved on this phone only");
  await expect(b.page.getByTestId("f-event-title")).toHaveValue("Annual Meet · B");

  // Back on the list: A's version keeps its place, B's version is a separate copy. Both go to the account.
  await b.page.getByRole("link", { name: "Back to business invitations" }).click();
  await b.page.getByTestId("biz-dashboard-link").click();
  await expect.poll(async () => (await b.page.getByTestId("biz-card-title").allTextContents()).sort(), { timeout: 30_000 }).toEqual(["Annual Meet · A", "Annual Meet · B · this phone's copy"]);
  await expect.poll(() => active(db).map((r) => (r.doc.event as { title: string }).title).sort(), { timeout: 30_000 }).toEqual(["Annual Meet · A", "Annual Meet · B · this phone's copy"]);
  expect(active(db).find((r) => r.id === id)?.doc.event).toMatchObject({ title: "Annual Meet · A" });
  await expect(b.page.getByTestId("biz-sync")).toContainText("All saved");
  await b.close();
});

test("slow internet: the editor stays quick, says so, and saves when the replies come", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const db = newDb(), net = newNet();
  await fake(page, db, net);
  await signIn(page);
  net.delay = 3500;
  const id = await newInvitation(page, "Dealer Meet");
  // Typing is never held up by the network: the preview redraws at once.
  const before = Number(await page.getByTestId("biz-canvas").getAttribute("data-render"));
  await page.getByTestId("f-event-purpose").fill("New range launch for our dealers");
  await expect.poll(async () => Number(await page.getByTestId("biz-canvas").getAttribute("data-render")), { timeout: 3000 }).toBeGreaterThan(before);
  await expect(page.getByTestId("biz-title")).toHaveText("Dealer Meet");
  await expect(page.getByTestId("biz-saved")).toHaveText("Slow internet · still saving to your account…", { timeout: 20_000 });
  await expect(page.getByTestId("biz-saved")).toHaveText("Saved to your account", { timeout: 90_000 });
  expect((active(db)[0].doc.event as { purpose: string }).purpose).toBe("New range launch for our dealers");

  // A new phone on slow internet opens the link: it waits for the account, then shows the invitation.
  const b = await otherPhone(browser, db, { offline: false, delay: 2500, dropSave: 0 });
  await b.page.goto(`/invitations/business/edit/?id=${id}`);
  await expect(b.page.getByTestId("biz-looking")).toBeVisible();
  await expect(b.page.getByTestId("f-event-title")).toHaveValue("Dealer Meet", { timeout: 60_000 });
  await b.close();
});

test("offline: saved on this phone, and it goes to the account when the internet is back", async ({ page }) => {
  test.setTimeout(120_000);
  const db = newDb(), net = newNet();
  await fake(page, db, net);
  await signIn(page);
  net.offline = true;
  await newInvitation(page, "Offline Workshop");
  await expect(page.getByTestId("biz-saved")).toHaveText("Saved on this phone · goes to your account when you're online", { timeout: 30_000 });
  await page.goto("/invitations/business/mine/");
  await expect(page.getByTestId("biz-sync")).toHaveAttribute("data-phase", "offline", { timeout: 30_000 });
  await expect(page.getByTestId("biz-sync")).toContainText("You're offline");
  await expect(page.getByTestId("biz-card-cloud")).toHaveAttribute("data-in-account", "no");
  expect(db.rows).toHaveLength(0);

  net.offline = false;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.getByTestId("biz-sync")).toContainText("All saved", { timeout: 30_000 });
  await expect(page.getByTestId("biz-card-cloud")).toHaveAttribute("data-in-account", "yes");
  expect((active(db)[0].doc.event as { title: string }).title).toBe("Offline Workshop");
});

test("a reply lost on a bad network does not make a false copy", async ({ page }) => {
  test.setTimeout(120_000);
  const db = newDb(), net = newNet();
  await fake(page, db, net);
  await signIn(page);
  net.dropSave = 1;
  await newInvitation(page, "Launch");
  await expect.poll(() => active(db).length, { timeout: 30_000 }).toBe(1);
  await page.getByTestId("f-event-title").fill("Launch Night");
  await savedInAccount(page);
  expect(active(db)).toHaveLength(1);
  expect((active(db)[0].doc.event as { title: string }).title).toBe("Launch Night");
  expect((await localList(page)).map((d) => d.event.title)).toEqual(["Launch Night"]);
});

test("the account's limits and rules: extra photos stay on the phone, payment details are refused", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const db = newDb();
  // 20 photos already in the account (just uploaded, so nothing removes them).
  for (let i = 0; i < 20; i++) db.files.set(`${ME}/${String(i).padStart(2, "0")}aaaaaaaaaaaaaaaaaaaaaa`, { data: Buffer.from("x"), type: "image/jpeg", created: new Date().toISOString() });
  await fake(page, db, newNet());
  await signIn(page);
  const id = await newInvitation(page, "Partner Summit");
  await addVenuePhoto(page);
  await savedInAccount(page);
  expect(db.files.size).toBe(20); // the 21st photo was not uploaded
  expect(active(db)).toHaveLength(1); // but the invitation itself is in the account

  await page.goto("/invitations/business/mine/");
  await expect(page.getByTestId("biz-sync-photos")).toHaveText("1 photo stays on this phone only: your account keeps up to 20 photos.", { timeout: 30_000 });

  // On another phone the invitation opens; the photo that stayed behind is explained, not silently missing.
  const b = await otherPhone(browser, db);
  await b.page.goto(`/invitations/business/edit/?id=${id}`);
  await expect(b.page.getByTestId("f-event-title")).toHaveValue("Partner Summit", { timeout: 30_000 });
  await open(b.page, "venue");
  await expect(b.page.getByTestId("slot-venue-note")).toContainText("This photo is not on this phone");
  await b.close();

  // Payment details never go to the account: the invitation stays on this phone, with the reason.
  await page.getByTestId("biz-card-edit").click();
  await open(page, "more");
  await page.getByTestId("f-more-notes").fill("Please pay to rahul@okaxis");
  await expect(page.getByTestId("biz-cloud-note")).toContainText("Payment details", { timeout: 30_000 });
  await expect(page.getByTestId("biz-saved")).toHaveText("Saved on this phone only");
  expect(JSON.stringify(db.rows)).not.toContain("okaxis");
  await page.getByTestId("f-more-notes").fill("Please arrive by 9:30");
  await savedInAccount(page);
  expect((active(db)[0].doc.more as { notes: string }).notes).toBe("Please arrive by 9:30");
});
