import { expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// DreamLive backup & sync (plan step 7) on the LIVE build (site/). Supabase is FAKED with an in-memory copy of
// migration 0017's rules (tests/../supabase/tests/50_dreamlive_0017.sql checks the real SQL); nothing reaches the real project.
test.use({ baseURL: "http://localhost:4174" });

const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const ME = "11111111-1111-1111-1111-111111111111";
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";
const PHOTO = `data:image/png;base64,${PNG}`;
const WHY = "Because my family deserves a calm place";

type Row = { id: string; doc: Record<string, unknown>; version: number; changed_at: string; deleted: boolean };
type WallFile = { data: Buffer; type: string; cache: string };
type Db = { rows: Row[]; files: Map<string, Buffer>; wall: Map<string, WallFile>; calls: string[] };
const newDb = (): Db => ({ rows: [], files: new Map(), wall: new Map(), calls: [] });
// Migration 0019 (step 7b): the names allowed in my own "dreamlive-wall" folder, at most 24 files, 300 KB each.
const WALL_NAME = new RegExp(`^${ME}/(link\\.json|[a-z0-9]{20,40}/(manifest\\.json|img/[A-Za-z0-9_-]{1,64}-(lock|home)\\.jpg))$`);
const SIGNED = `${SB}/storage/v1/object/sign/dreamlive-wall/`;

async function fake(page: Page, db: Db) {
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request();
    const url = new URL(r.url());
    const path = url.pathname;
    db.calls.push(`${r.method()} ${path}`);
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    const err = (message: string) => json({ message }, 400);
    if (r.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    // A signed link works without signing in (like the real Storage).
    const signed = path.match(/^\/storage\/v1\/object\/sign\/dreamlive-media\/(.+)$/);
    if (signed) return route.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: db.files.get(decodeURIComponent(signed[1])) });
    const wallSigned = path.match(/^\/storage\/v1\/object\/sign\/dreamlive-wall\/(.+)$/);
    if (wallSigned && r.method() === "GET") {
      const f = db.wall.get(decodeURIComponent(wallSigned[1]));
      return f ? route.fulfill({ status: 200, contentType: f.type, headers: { "access-control-allow-origin": "*" }, body: f.data }) : json({ statusCode: "404", error: "not_found", message: "Object not found" }, 400);
    }
    if (r.headers()["authorization"] !== "Bearer test-access") return r.method() === "GET" ? json([]) : json({ message: "JWT expired" }, 401);
    const a = () => (r.postData() ? r.postDataJSON() : {});
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];

    if (path === "/rest/v1/dl_dreams") return json(db.rows);
    if (rpc === "dl_save_dream") {
      const { p_id, p_doc, p_version, p_changed_at } = a();
      if (JSON.stringify(p_doc).includes('"data:')) return err("Photos must be uploaded, not pasted into the dream.");
      if (p_doc.id !== p_id) return err("This dream could not be saved.");
      const cur = db.rows.find((x) => x.id === p_id);
      if (!cur) { db.rows.push({ id: p_id, doc: p_doc, version: p_version, changed_at: p_changed_at, deleted: false }); return json(true); }
      if (cur.deleted && p_version <= cur.version) return json(false);
      if (!cur.deleted && (cur.version > p_version || (cur.version === p_version && cur.changed_at >= p_changed_at))) return json(false);
      Object.assign(cur, { doc: p_doc, version: p_version, changed_at: p_changed_at, deleted: false });
      return json(true);
    }
    if (rpc === "dl_delete_dream") {
      const cur = db.rows.find((x) => x.id === a().p_id);
      if (cur) Object.assign(cur, { doc: {}, deleted: true, version: Math.max(cur.version, a().p_version), changed_at: new Date().toISOString() });
      return route.fulfill({ status: 204, body: "" });
    }
    if (rpc === "dl_delete_backup") { db.rows = []; return route.fulfill({ status: 204, body: "" }); }

    if (path === "/storage/v1/object/list/dreamlive-media") {
      const prefix = a().prefix as string;
      return json([...db.files.keys()].filter((k) => k.startsWith(prefix)).map((k) => ({ name: k.slice(prefix.length) })));
    }
    if (path === "/storage/v1/object/sign/dreamlive-media") return json((a().paths as string[]).map((p) => ({ path: p, error: db.files.has(p) ? null : "not found", signedURL: db.files.has(p) ? `/object/sign/dreamlive-media/${p}?token=t` : null })));
    if (path === "/storage/v1/object/dreamlive-media" && r.method() === "DELETE") {
      for (const p of a().prefixes as string[]) db.files.delete(p);
      return json([]);
    }
    // ── dreamlive-wall (0019): only my own folder, only the expected names ──
    const mine = (p: string) => WALL_NAME.test(p);
    const auth = path.match(/^\/storage\/v1\/object\/authenticated\/dreamlive-wall\/(.+)$/);
    if (auth) {
      const p = decodeURIComponent(auth[1]), f = mine(p) ? db.wall.get(p) : undefined;
      return f ? route.fulfill({ status: 200, contentType: f.type, headers: { "access-control-allow-origin": "*" }, body: f.data }) : json({ statusCode: "404", error: "not_found", message: "Object not found" }, 400);
    }
    if (path === "/storage/v1/object/list/dreamlive-wall") {
      const prefix = a().prefix as string, out = new Map<string, { name: string; id: string | null }>();
      for (const k of db.wall.keys()) {
        if (!k.startsWith(prefix) || !mine(k)) continue;
        const rest = k.slice(prefix.length), dir = rest.includes("/");
        out.set(dir ? rest.split("/")[0] : rest, { name: dir ? rest.split("/")[0] : rest, id: dir ? null : "id" });
      }
      return json([...out.values()]);
    }
    if (path === "/storage/v1/object/sign/dreamlive-wall") return json((a().paths as string[]).map((p) => ({ path: p, error: mine(p) && db.wall.has(p) ? null : "not found", signedURL: mine(p) && db.wall.has(p) ? `/object/sign/dreamlive-wall/${p}?token=t` : null })));
    const sign1 = path.match(/^\/storage\/v1\/object\/sign\/dreamlive-wall\/(.+)$/);
    if (sign1 && r.method() === "POST") {
      const p = decodeURIComponent(sign1[1]);
      return mine(p) && db.wall.has(p) ? json({ signedURL: `/object/sign/dreamlive-wall/${p}?token=t${a().expiresIn}` }) : json({ statusCode: "404", error: "not_found", message: "Object not found" }, 400);
    }
    if (path === "/storage/v1/object/dreamlive-wall" && r.method() === "DELETE") {
      for (const p of a().prefixes as string[]) if (mine(p)) db.wall.delete(p);
      return json([]);
    }
    const wallUp = path.match(/^\/storage\/v1\/object\/dreamlive-wall\/(.+)$/);
    if (wallUp && r.method() === "POST") {
      const p = decodeURIComponent(wallUp[1]), h = r.headers(), body = r.postDataBuffer() ?? Buffer.alloc(0);
      if (!mine(p)) return json({ statusCode: "403", message: "new row violates row-level security policy" }, 400);
      if (!["image/jpeg", "application/json"].includes(h["content-type"])) return json({ statusCode: "415", message: "mime type not supported" }, 400);
      if (body.length > 307200) return json({ statusCode: "413", message: "The object exceeded the maximum allowed size" }, 400);
      if (db.wall.has(p) && h["x-upsert"] !== "true") return json({ message: "Duplicate" }, 409);
      if ([...db.wall.keys()].filter((k) => k.startsWith(`${ME}/`)).length >= 24) return json({ statusCode: "403", message: "new row violates row-level security policy" }, 400);
      db.wall.set(p, { data: body, type: h["content-type"], cache: h["cache-control"] ?? "" });
      return json({ Key: p });
    }

    const up = path.match(/^\/storage\/v1\/object\/dreamlive-media\/(.+)$/);
    if (up && r.method() === "POST") {
      const key = decodeURIComponent(up[1]);
      if (!key.startsWith(`${ME}/ph_`)) return json({ message: "denied" }, 403);
      if (db.files.has(key)) return json({ message: "Duplicate" }, 409);
      // 0018: up to 250 KB per file, 20 files per person (bucket limit + insert policy).
      if ((r.postDataBuffer()?.length ?? 0) > 256000) return json({ statusCode: "413", message: "The object exceeded the maximum allowed size" }, 400);
      if ([...db.files.keys()].filter((k) => k.startsWith(`${ME}/`)).length >= 20) return json({ statusCode: "403", message: "new row violates row-level security policy" }, 400);
      db.files.set(key, r.postDataBuffer() ?? Buffer.alloc(0));
      return json({ Key: key });
    }
    return r.method() === "GET" ? json([]) : json({});
  });
}

const dream = (id: string, title: string, extra: Record<string, unknown> = {}) => {
  const now = "2026-12-19T05:00:00.000Z";
  return { id, category: "home", customCategory: "", title, why: WHY, targetDate: "2028-12-31", targetTime: "", timezone: "Asia/Kolkata", amount: "5000000",
    affirmation: "", photo: "", personalPhoto: "", milestones: [], actions: [], progress: 0, status: "active", onWallpaper: true, achievedOn: "",
    sort: 0, version: 1, createdAt: now, updatedAt: now, ...extra };
};

/** A phone (its own browser storage), signed in, sharing one fake database with the other phones. */
async function phone(browser: Browser, db: Db, dreams: unknown[] = [], photos: Record<string, string> = {}) {
  const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata" });
  const page = await ctx.newPage();
  await fake(page, db);
  await page.addInitScript(({ uid }) => {
    localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "sunita@example.com" } }));
  }, { uid: ME });
  await page.goto("/dreamlive/");
  await page.evaluate(async ({ dreams, photos }) => {
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify({ v: 1, dreams }));
    const d = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open("dilo-dreamlive", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos"); r.onsuccess = () => ok(r.result); });
    for (const [k, v] of Object.entries(photos)) await new Promise((ok) => { const t = d.transaction("photos", "readwrite"); t.objectStore("photos").put(v, k); t.oncomplete = ok; });
    d.close();
  }, { dreams, photos });
  await page.reload();
  return { page, close: () => ctx.close() };
}

const local = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("dilo-dreamlive:v1") ?? "{}").dreams ?? []);
const photoOnPhone = (page: Page, key: string) => page.evaluate((k) => new Promise((ok) => { const r = indexedDB.open("dilo-dreamlive", 1); r.onsuccess = () => { const g = r.result.transaction("photos").objectStore("photos").get(k); g.onsuccess = () => ok(g.result ?? null); }; }), key);

test("backup is off until turned on; then a second phone gets the same dreams and photos", async ({ browser }) => {
  const db = newDb();
  const a = await phone(browser, db, [dream("dr_goa001", "Our sea-facing home in Goa", { photo: "ph_goa001" })], { ph_goa001: PHOTO });
  await expect(a.page.getByTestId("dl-backup-on")).toBeVisible();
  expect(db.calls.filter((c) => c.includes("dl_dreams") || c.includes("dreamlive-media"))).toEqual([]); // nothing sent before consent
  await a.page.getByTestId("dl-backup-on").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("1 sent");
  expect(db.rows).toHaveLength(1);
  expect(JSON.stringify(db.rows[0].doc)).not.toContain("data:");
  expect(db.rows[0].doc).toMatchObject({ title: "Our sea-facing home in Goa", photo: "ph_goa001", why: WHY });
  expect([...db.files.keys()]).toEqual([`${ME}/ph_goa001`]);

  const b = await phone(browser, db);
  await b.page.getByTestId("dl-backup-on").click();
  await expect(b.page.getByTestId("dl-sync-note")).toContainText("1 brought to this phone");
  await expect(b.page.getByTestId("dl-title")).toHaveText("Our sea-facing home in Goa");
  expect(await photoOnPhone(b.page, "ph_goa001")).toMatch(/^data:image\/png;base64,/);
  await expect(b.page.getByTestId("dl-photo")).toBeVisible();
  await a.close(); await b.close();
});

test("newer wins both ways; deletes and replaced photos reach the backup and the other phone", async ({ browser }) => {
  const db = newDb();
  const a = await phone(browser, db, [dream("dr_goa001", "Goa home", { photo: "ph_old001" }), dream("dr_car001", "Red car", { sort: 1 })], { ph_old001: PHOTO });
  await a.page.getByTestId("dl-backup-on").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("2 sent");
  const b = await phone(browser, db);
  await b.page.getByTestId("dl-backup-on").click();
  await expect(b.page.getByTestId("dl-card")).toHaveCount(2);

  // Phone B edits the Goa dream (new title, new photo): version 2.
  await b.page.evaluate((photo) => {
    const s = JSON.parse(localStorage.getItem("dilo-dreamlive:v1")!);
    s.dreams = s.dreams.map((d: { id: string; version: number }) => (d.id === "dr_goa001" ? { ...d, title: "Goa sea home", photo: "ph_new001", version: 2, updatedAt: "2026-12-19T06:00:00.000Z" } : d));
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify(s));
    return new Promise((ok) => { const r = indexedDB.open("dilo-dreamlive", 1); r.onsuccess = () => { const t = r.result.transaction("photos", "readwrite"); t.objectStore("photos").put(photo, "ph_new001"); t.oncomplete = ok; }; });
  }, PHOTO);
  await b.page.getByTestId("dl-sync").click();
  await expect(b.page.getByTestId("dl-sync-note")).toContainText("1 sent");
  expect([...db.files.keys()].sort()).toEqual([`${ME}/ph_new001`]); // the replaced photo left the backup

  // Phone A still has the old copy: syncing brings the new one and never sends the old one back.
  await a.page.reload(); // opening the dashboard syncs by itself
  await expect(a.page.getByText("Goa sea home")).toBeVisible();
  expect(db.rows.find((r) => r.id === "dr_goa001")!.doc.title).toBe("Goa sea home");
  expect(await photoOnPhone(a.page, "ph_new001")).toMatch(/^data:image/);

  // Phone A deletes the car → tombstone → phone B loses it too.
  await a.page.getByTestId("dl-card").filter({ hasText: "Red car" }).getByTestId("dl-delete").click();
  await a.page.getByTestId("dl-delete-yes").click();
  await a.page.getByTestId("dl-sync").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText(/backed up/i);
  const car = db.rows.find((r) => r.id === "dr_car001")!;
  expect(car).toMatchObject({ deleted: true, doc: {} });
  await b.page.getByTestId("dl-sync").click();
  await expect(b.page.getByTestId("dl-card")).toHaveCount(1);
  expect((await local(b.page)).map((d: { id: string }) => d.id)).toEqual(["dr_goa001"]);
  await a.close(); await b.close();
});

test("backup copies are at most 250 KB (a big photo is made smaller) and 20 per person; extra photos stay on the phone", async ({ browser }) => {
  const db = newDb();
  // A noisy 420×420 PNG: far over 250 KB, like a big wallpaper photo.
  const make = await browser.newPage();
  const big = await make.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 420; c.height = 420;
    const x = c.getContext("2d")!; const img = x.createImageData(420, 420);
    for (let i = 0; i < img.data.length; i++) img.data[i] = i % 4 === 3 ? 255 : Math.floor(Math.random() * 256);
    x.putImageData(img, 0, 0); return c.toDataURL("image/png");
  });
  await make.close();
  expect(Buffer.from(big.split(",")[1], "base64").length).toBeGreaterThan(256000);
  const dreams = Array.from({ length: 21 }, (_, i) => dream(`dr_d${String(i).padStart(4, "0")}`, `Dream ${i}`, { sort: i, photo: `ph_p${String(i).padStart(4, "0")}` }));
  const photos = Object.fromEntries(dreams.map((d, i) => [d.photo as string, i === 0 ? big : PHOTO]));
  const a = await phone(browser, db, dreams, photos);
  await a.page.getByTestId("dl-backup-on").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("21 sent");
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("1 photo stays on this phone only (backup keeps up to 20 photos, 250 KB each)");
  expect(db.rows).toHaveLength(21); // every dream is backed up
  expect(db.files.size).toBe(20);
  const first = db.files.get(`${ME}/ph_p0000`)!;
  expect(first.length).toBeLessThanOrEqual(256000);
  expect(first.subarray(0, 3).toString("hex")).toBe("ffd8ff"); // re-made as a JPEG
  expect(await photoOnPhone(a.page, "ph_p0000")).toBe(big); // the phone keeps its own photo unchanged
  expect(await photoOnPhone(a.page, "ph_p0020")).toBe(PHOTO);
  await a.close();
});

test("delete my backup empties the account but keeps the dreams on this phone; turning off stops syncing", async ({ browser }) => {
  const db = newDb();
  const a = await phone(browser, db, [dream("dr_goa001", "Goa home", { photo: "ph_goa001" })], { ph_goa001: PHOTO });
  await a.page.getByTestId("dl-backup-on").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("1 sent");
  await a.page.getByTestId("dl-backup-delete").click();
  await a.page.getByTestId("dl-backup-delete-yes").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("Backup deleted");
  expect(db.rows).toHaveLength(0);
  expect(db.files.size).toBe(0);
  await expect(a.page.getByTestId("dl-card")).toHaveCount(1);
  await expect(a.page.getByTestId("dl-backup-on")).toBeVisible();

  await a.page.getByTestId("dl-backup-on").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("1 sent");
  await a.page.getByTestId("dl-backup-off").click();
  const before = db.calls.length;
  await a.page.reload();
  await expect(a.page.getByTestId("dl-backup-on")).toBeVisible();
  expect(db.calls.slice(before).filter((c) => c.includes("dl_dreams"))).toEqual([]);
  await a.close();
});

// ── Step 7b: the Android app gets its pictures from the account (migration 0019) ──
const wallKeys = (db: Db) => [...db.wall.keys()].sort();
/** What the app sees when it opens the link (no sign-in, like the real signed link). */
function appView(db: Db, link: string) {
  expect(link.startsWith(SIGNED)).toBe(true);
  const f = db.wall.get(decodeURIComponent(new URL(link).pathname.slice("/storage/v1/object/sign/dreamlive-wall/".length)));
  expect(f, "the app's link must open the manifest").toBeTruthy();
  return { m: JSON.parse(f!.data.toString()), cache: f!.cache };
}
async function connect(page: Page) {
  await page.getByTestId("dl-app-connect").click();
  await expect(page.getByTestId("dl-app-open")).toBeVisible();
  const href = (await page.getByTestId("dl-app-open").getAttribute("href"))!;
  expect(href).toMatch(/^intent:\/\/connect\?m=[^#]+#Intent;scheme=dilodreamlive;package=com\.dilowish\.dreamlive;S\.browser_fallback_url=/);
  return decodeURIComponent(href.match(/\?m=([^#]+)/)![1]);
}

test("the Android app connects with a link and gets only the wallpaper pictures (step 7b)", async ({ browser }) => {
  const db = newDb();
  const a = await phone(browser, db, [
    dream("dr_goa001", "Our sea-facing home in Goa", { photo: "ph_goa001", personalPhoto: "ph_me0001" }),
    dream("dr_car002", "Red car", { onWallpaper: false, sort: 1 }),
  ], { ph_goa001: PHOTO, ph_me0001: PHOTO });
  await a.page.getByTestId("dl-backup-on").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("2 sent");
  await expect(a.page.getByTestId("dl-app-connect")).toBeEnabled();
  expect(wallKeys(db)).toEqual([]); // nothing for the app until the person connects it

  const link = await connect(a.page);
  await expect(a.page.getByTestId("dl-app-note")).toContainText("Ready: 1 dream for the app");
  await expect(a.page.getByTestId("dl-app-status")).toBeVisible();
  expect(link).toMatch(new RegExp(`^${SIGNED}${ME}/[a-z0-9]{24}/manifest\\.json\\?token=`));
  const { m, cache } = appView(db, link);
  expect(cache).toBe("max-age=0"); // the app never gets an old copy from a cache
  expect(m).toMatchObject({ format: "dilo-dreamlive-cloud", v: 1, self: link });
  expect(m.dreams.map((d: { id: string }) => d.id)).toEqual(["dr_goa001"]); // only "use for wallpapers" dreams
  const d = m.dreams[0];
  expect(d.lock.image).toMatch(/^img\/dr_goa001_[0-9a-f]{10}-lock\.jpg$/);
  expect(Object.keys(m.files).sort()).toEqual([d.home.image, d.lock.image].sort());
  for (const [name, url] of Object.entries(m.files as Record<string, string>)) {
    expect(url.startsWith(`${SIGNED}${ME}/`) && url.includes(`/${name}?token=`)).toBe(true);
    const pic = db.wall.get(new URL(url).pathname.slice("/storage/v1/object/sign/dreamlive-wall/".length))!;
    expect(pic.data.subarray(0, 3).toString("hex")).toBe("ffd8ff");
    expect(pic.data.length).toBeLessThanOrEqual(300 * 1024);
  }
  // Private things never reach the app.
  expect(JSON.stringify(m)).not.toContain(WHY);
  expect(Object.keys(d).sort()).toEqual(["home", "id", "lock", "targetDate", "timezone", "title", "version"]); // no amount, why, notes
  expect(JSON.stringify(m)).not.toContain("ph_me0001");
  expect(wallKeys(db)).toHaveLength(4); // link.json, manifest.json, 2 pictures
  // DL_SAVE_SAMPLE=1: keep this real website manifest + pictures for the Android tests (android/core/src/test/resources).
  if (process.env.DL_SAVE_SAMPLE) {
    const dir = join(__dirname, "../android/core/src/test/resources/web-cloud");
    mkdirSync(join(dir, "img"), { recursive: true });
    writeFileSync(join(dir, "manifest.json"), JSON.stringify(m, null, 1));
    for (const [name, url] of Object.entries(m.files as Record<string, string>)) writeFileSync(join(dir, name), db.wall.get(new URL(url).pathname.slice("/storage/v1/object/sign/dreamlive-wall/".length))!.data);
  }
  expect(JSON.parse(db.wall.get(`${ME}/link.json`)!.data.toString())).toMatchObject({ v: 1, size: { w: expect.any(Number), h: expect.any(Number) } });

  // Another phone of the same person edits the dream: its sync sends the app new pictures; the link stays the same.
  const b = await phone(browser, db);
  await b.page.getByTestId("dl-backup-on").click();
  await expect(b.page.getByTestId("dl-sync-note")).toContainText("2 brought to this phone");
  await b.page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("dilo-dreamlive:v1")!);
    st.dreams = st.dreams.map((x: { id: string; version: number }) => (x.id === "dr_goa001" ? { ...x, title: "Our Goa home", version: x.version + 1, updatedAt: "2026-12-22T06:00:00.000Z" } : x));
    localStorage.setItem("dilo-dreamlive:v1", JSON.stringify(st));
  });
  await b.page.reload(); // opening the dashboard syncs
  await expect(b.page.getByTestId("dl-app-note")).toContainText("New pictures sent to the app");
  await expect(b.page.getByTestId("dl-app-status")).toBeVisible();
  const after = appView(db, link).m;
  expect(after.dreams[0].title).toBe("Our Goa home");
  expect(after.dreams[0].lock.image).not.toBe(d.lock.image);
  expect(wallKeys(db)).toHaveLength(4); // the old pictures left
  for (const url of Object.values(after.files as Record<string, string>)) expect(db.wall.has(new URL(url).pathname.slice("/storage/v1/object/sign/dreamlive-wall/".length))).toBe(true);

  // Nothing changed → nothing drawn or sent again.
  const before = db.calls.length;
  await b.page.getByTestId("dl-sync").click();
  await expect(b.page.getByTestId("dl-sync-note")).toContainText("Everything is backed up");
  await expect(b.page.getByTestId("dl-sync")).toBeEnabled();
  expect(db.calls.slice(before).filter((c) => c.startsWith("POST /storage/v1/object/dreamlive-wall/"))).toEqual([]);

  // Disconnect: every file goes, so the link no longer opens anything.
  await b.page.getByTestId("dl-app-disconnect").click();
  await expect(b.page.getByTestId("dl-app-note")).toContainText("disconnected");
  expect(wallKeys(db)).toEqual([]);
  await expect(b.page.getByTestId("dl-app-connect")).toHaveText("📱 Connect the app");
  await a.close(); await b.close();
});

test("the app gets at most 5 wallpaper dreams; deleting the backup also disconnects the app", async ({ browser }) => {
  const db = newDb();
  const dreams = Array.from({ length: 6 }, (_, i) => dream(`dr_w${String(i).padStart(4, "0")}`, `Wall dream ${i}`, { sort: i }));
  const a = await phone(browser, db, dreams);
  await a.page.getByTestId("dl-backup-on").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("6 sent");
  const link = await connect(a.page);
  await expect(a.page.getByTestId("dl-app-note")).toContainText("Ready: 5 dreams for the app. Only the first 5 wallpaper dreams go to the app (1 more stays");
  const { m } = appView(db, link);
  expect(m.dreams.map((d: { title: string }) => d.title)).toEqual(["Wall dream 0", "Wall dream 1", "Wall dream 2", "Wall dream 3", "Wall dream 4"]);
  expect(wallKeys(db)).toHaveLength(12);

  await a.page.getByTestId("dl-backup-delete").click();
  await a.page.getByTestId("dl-backup-delete-yes").click();
  await expect(a.page.getByTestId("dl-sync-note")).toContainText("Backup deleted");
  expect(wallKeys(db)).toEqual([]);
  expect(db.rows).toHaveLength(0);
  await a.close();
});

test("signed out: a sign-in link that comes back here", async ({ page }) => {
  await page.goto("/dreamlive/");
  await expect(page.getByTestId("dl-backup-signin")).toHaveAttribute("href", "/login/?next=/dreamlive/");
});

test.describe("phone build", () => {
  test.use({ baseURL: "http://localhost:4173" });
  test("says backup lives on dilowish.com", async ({ page }) => {
    await page.goto("/dreamlive/");
    await expect(page.getByTestId("dl-backup-none")).toContainText("dilowish.com");
  });
});
