import { expect, test, type Browser, type Page, type Request } from "@playwright/test";

// Phase C: invitations saved in the customer's account on the LIVE build (site/).
// Supabase is FAKED here with a small in-memory copy of migration 0007's rules; tests never reach the real project.
test.use({ baseURL: "http://localhost:4174" });

const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const ME = "11111111-1111-1111-1111-111111111111";
const OTHER = "99999999-9999-9999-9999-999999999999";
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", "base64");

type Inv = { id: string; owner_id: string; slug: string; template_id: string; package_id: string; draft: Record<string, unknown>; draft_updated_at: string; current_version: number | null; published_at: string | null };
type Pass = { invitation_id: string; code: string; name: string; seats: number; events: string[]; off: boolean; opened_at: string | null; created_at: string };
type Db = { invitations: Inv[]; versions: { invitation_id: string; version: number; content: Record<string, unknown>; published_at: string }[]; rsvps: Record<string, unknown>[]; storage: string[]; media: string[]; passes: Pass[]; admin: boolean };

let clock = Date.parse("2026-12-10T10:00:00Z");
const tick = () => new Date((clock += 1000)).toISOString();

export function newDb(): Db { return { invitations: [], versions: [], rsvps: [], storage: [], media: [], passes: [], admin: false }; }

/** Fakes Supabase for one page (or context). `db` can be shared between pages to act as the one real database. */
async function fake(page: Page, db: Db) {
  const calls: Request[] = [];
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request(); calls.push(r);
    const url = new URL(r.url());
    const path = url.pathname;
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    const err = (message: string) => json({ message }, 400);
    const args = () => (r.postData() ? r.postDataJSON() : {});
    const uid = r.headers()["authorization"] === "Bearer test-access" ? ME : null;
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    const mine = (id: unknown) => db.invitations.find((i) => i.id === id && i.owner_id === uid);

    // ── visitors ──
    if (rpc === "get_published_invitation") {
      const i = db.invitations.find((x) => x.slug === args().p_slug && x.current_version);
      const v = i && db.versions.find((x) => x.invitation_id === i.id && x.version === i.current_version);
      return json(v ? { ...v.content, slug: i!.slug, version: v.version } : null);
    }
    if (rpc === "submit_invitation_rsvp") {
      const a = args();
      const i = db.invitations.find((x) => x.slug === a.p_slug && x.current_version);
      if (!i) return err("This invitation is not available.");
      if (i.package_id === "basic") return err("This invitation does not take replies.");
      if (!/^[A-Za-z0-9-]{16,64}$/.test(a.p_guest_key)) return err("Bad request.");
      const prev = db.rsvps.find((x) => x.invitation_id === i.id && x.key === a.p_guest_key);
      const row = { invitation_id: i.id, key: a.p_guest_key, id: prev?.id ?? `r${db.rsvps.length + 1}`, name: a.p_name, answer: a.p_answer, guests: a.p_guests, events: a.p_events, message: a.p_message, updated_at: tick() };
      if (prev) Object.assign(prev, row); else db.rsvps.push(row);
      return route.fulfill({ status: 204, body: "" });
    }
    const hasPasses = (i: Inv) => i.package_id !== "basic";
    if (rpc === "open_guest_pass") {
      const a = args();
      const i = db.invitations.find((x) => x.slug === a.p_slug && x.current_version);
      const g = i && hasPasses(i) && db.passes.find((x) => x.invitation_id === i.id && x.code === a.p_code && !x.off);
      if (!i || !g) return json(null);
      const v = db.versions.find((x) => x.invitation_id === i.id && x.version === i.current_version)!;
      const events = (v.content.events as { id: string }[]).filter((e) => !g.events.length || g.events.includes(e.id));
      g.opened_at ??= tick();
      return json({ ...v.content, events, slug: i.slug, version: v.version, pass: { code: g.code, name: g.name, seats: g.seats } });
    }
    if (rpc === "submit_guest_pass_rsvp") {
      const a = args();
      const i = db.invitations.find((x) => x.slug === a.p_slug && x.current_version);
      const g = i && db.passes.find((x) => x.invitation_id === i.id && x.code === a.p_code && !x.off);
      if (!i || !g) return err("This personal link isn't active.");
      if (a.p_guests > g.seats) return err(`Up to ${g.seats} seats for you.`);
      const key = `pass:${g.code}`;
      const prev = db.rsvps.find((x) => x.invitation_id === i.id && x.key === key);
      const row = { invitation_id: i.id, key, pass_code: g.code, id: prev?.id ?? `r${db.rsvps.length + 1}`, name: a.p_name, answer: a.p_answer, guests: a.p_guests, events: a.p_events, message: a.p_message, updated_at: tick() };
      if (prev) Object.assign(prev, row); else db.rsvps.push(row);
      return route.fulfill({ status: 204, body: "" });
    }
    const signGet = path.match(/^\/storage\/v1\/object\/sign\/invite-media\/(.+)$/);
    if (signGet && r.method() === "GET") return route.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: PNG });
    if (path === "/storage/v1/object/sign/invite-media") {
      // Owner, or anyone while the live version uses the photo (invite_media_access 'read').
      const ok = (p: string) => db.invitations.some((i) => p.startsWith(`inv/${i.id}/`) && (i.owner_id === uid || db.versions.some((v) => v.invitation_id === i.id && v.version === i.current_version && JSON.stringify(v.content).includes(p))));
      return json((args().paths as string[]).map((p) => ({ path: p, error: ok(p) ? null : "not found", signedURL: ok(p) ? `/object/sign/invite-media/${p}?token=t` : null })));
    }
    if (!uid) {
      if (r.method() === "GET") return json([]);
      return json({ message: "JWT expired" }, 401);
    }

    // ── owner ──
    if (rpc === "is_platform_admin") return json(db.admin);
    if (rpc === "create_invitation") {
      const a = args();
      const id = `aaaaaaaa-0000-4000-8000-${String(db.invitations.length + 1).padStart(12, "0")}`;
      const slug = `${String(a.p_names).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "invite"}-${String(db.invitations.length + 1).padStart(6, "0")}`;
      db.invitations.push({ id, owner_id: ME, slug, template_id: a.p_template, package_id: "basic", draft: {}, draft_updated_at: tick(), current_version: null, published_at: null });
      return json([{ id, slug }]);
    }
    if (rpc === "save_invitation_draft") {
      const a = args(); const i = mine(a.p_id);
      if (!i) return err("Invitation not found.");
      if (JSON.stringify(a.p_draft).includes('"data:')) return err("Photos must be uploaded, not pasted into the invitation.");
      if (a.p_seen !== i.draft_updated_at) return err("This invitation was changed on another device. Please reload it.");
      i.draft = a.p_draft; i.draft_updated_at = tick();
      return json(i.draft_updated_at);
    }
    if (rpc === "publish_invitation") {
      const i = mine(args().p_id); if (!i) return err("Invitation not found.");
      const v = Math.max(0, ...db.versions.filter((x) => x.invitation_id === i.id).map((x) => x.version)) + 1;
      const c = { ...i.draft, template: i.template_id, rsvpOff: i.package_id === "basic" } as Record<string, unknown>;
      if (i.package_id === "basic") { c.events = (c.events as unknown[]).slice(0, 1); c.familyA = []; c.familyB = []; }
      db.versions.push({ invitation_id: i.id, version: v, content: c, published_at: tick() });
      i.current_version = v; i.published_at = tick();
      return json(v);
    }
    if (rpc === "restore_invitation_version") {
      const a = args(); const i = mine(a.p_id); if (!i) return err("Invitation not found.");
      const old = db.versions.find((x) => x.invitation_id === i.id && x.version === a.p_version)!;
      const v = Math.max(...db.versions.filter((x) => x.invitation_id === i.id).map((x) => x.version)) + 1;
      db.versions.push({ invitation_id: i.id, version: v, content: old.content, published_at: tick() });
      i.current_version = v; i.published_at = tick(); i.draft = old.content; i.draft_updated_at = tick();
      return json(v);
    }
    if (rpc === "admin_set_invitation_package") {
      if (!db.admin) return err("Only DILO admins can change a package.");
      const i = db.invitations.find((x) => x.id === args().p_id)!; i.package_id = args().p_package;
      return route.fulfill({ status: 204, body: "" });
    }
    if (rpc === "add_invitation_photo") {
      const a = args(); const i = mine(a.p_id);
      if (!i || i.package_id === "basic") return err("Photos are not included in this invitation's package.");
      db.media.push(a.p_path); return route.fulfill({ status: 204, body: "" });
    }
    if (rpc === "unpublish_invitation") {
      const i = mine(args().p_id); if (!i) return err("Invitation not found.");
      i.current_version = null; i.published_at = null;
      return route.fulfill({ status: 204, body: "" });
    }
    if (rpc === "delete_invitation") {
      const i = mine(args().p_id); if (!i) return err("Invitation not found.");
      if (db.storage.some((x) => x.startsWith(`inv/${i.id}/`))) return err("test: photos must be removed through Storage first");
      db.invitations = db.invitations.filter((x) => x !== i);
      db.versions = db.versions.filter((x) => x.invitation_id !== i.id);
      db.rsvps = db.rsvps.filter((x) => x.invitation_id !== i.id);
      db.passes = db.passes.filter((x) => x.invitation_id !== i.id);
      db.media = db.media.filter((x) => !x.startsWith(`inv/${i.id}/`));
      return route.fulfill({ status: 204, body: "" });
    }
    if (rpc === "add_guest_passes") {
      const a = args(); const i = mine(a.p_id);
      if (!i || !hasPasses(i)) return err("Guest Pass is included in Premium and above.");
      const made = (a.p_names as string[]).map((n) => ({ invitation_id: i.id, code: `${n.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 12) || "guest"}-${String(db.passes.length + 1).padStart(8, "k")}`.slice(0, 21), name: n.trim(), seats: a.p_seats, events: a.p_events, off: false, opened_at: null, created_at: tick() }));
      db.passes.push(...made);
      return json(made);
    }
    if (rpc === "set_guest_pass_off" || rpc === "remove_guest_pass") {
      const a = args(); const i = mine(a.p_id);
      const g = i && db.passes.find((x) => x.invitation_id === i.id && x.code === a.p_code);
      if (!g) return err("Guest Pass not found.");
      if (rpc === "set_guest_pass_off") g.off = a.p_off; else db.passes = db.passes.filter((x) => x !== g);
      return route.fulfill({ status: 204, body: "" });
    }
    if (path === "/storage/v1/object/invite-media" && r.method() === "DELETE") {
      const gone = args().prefixes as string[];
      if (!gone.every((x) => db.invitations.some((i) => i.owner_id === uid && x.startsWith(`inv/${i.id}/`)))) return json([]);
      db.storage = db.storage.filter((x) => !gone.includes(x));
      return json(gone.map((name) => ({ name })));
    }
    const up = path.match(/^\/storage\/v1\/object\/invite-media\/(inv\/([0-9a-f-]{36})\/.+)$/);
    if (up && r.method() === "POST") {
      const i = mine(up[2]);
      if (!i || i.package_id === "basic") return json({ message: "new row violates row-level security policy" }, 403);
      db.storage.push(up[1]); return json({ Key: `invite-media/${up[1]}` });
    }
    const table = path.replace("/rest/v1/", "");
    const eq = (k: string) => url.searchParams.get(k)?.replace("eq.", "");
    if (r.method() === "GET" && table === "invitations") {
      const rows = db.invitations.filter((i) => i.owner_id === uid && (!eq("id") || i.id === eq("id")));
      return json(rows.map(({ owner_id: _o, ...x }) => x).reverse());
    }
    if (r.method() === "GET" && table === "invitation_versions") {
      const i = mine(eq("invitation_id"));
      return json(i ? db.versions.filter((v) => v.invitation_id === i.id).sort((a, b) => b.version - a.version).slice(0, 3) : []);
    }
    if (r.method() === "GET" && table === "invitation_rsvps") {
      const i = mine(eq("invitation_id"));
      return json(i ? db.rsvps.filter((x) => x.invitation_id === i.id) : []);
    }
    if (r.method() === "GET" && table === "invitation_guest_passes") {
      const i = mine(eq("invitation_id"));
      return json(i ? db.passes.filter((x) => x.invitation_id === i.id) : []);
    }
    if (r.method() === "GET" && table === "invitation_media") {
      const i = mine(eq("invitation_id"));
      return json(i ? db.media.filter((x) => x.startsWith(`inv/${i.id}/`)).map((path) => ({ path })) : []);
    }
    if (r.method() === "GET") return json([]);
    return json({ message: "not faked" }, 404);
  });
  return calls;
}

async function signedIn(page: Page) {
  await page.addInitScript((uid) => {
    localStorage.setItem("dilo-tours", JSON.stringify({ [uid]: ["home", "event", "community", "profile"] }));
    localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "sunita@example.com" } }));
  }, ME);
}

/** A guest on another phone: no account, nothing stored, same (fake) database. */
async function guestPhone(browser: Browser, db: Db) {
  const ctx = await browser.newContext({ baseURL: "http://localhost:4174", storageState: { cookies: [], origins: [] } });
  const g = await ctx.newPage();
  const calls = await fake(g, db);
  return { g, calls, ctx };
}

async function shareUrl(page: Page) {
  await expect(page.getByTestId("share-url")).toHaveText(/\/i\/\?s=[a-z0-9-]+$/);
  return (await page.getByTestId("share-url").textContent())!;
}

const rpcCalls = (calls: Request[], name: string) => calls.filter((c) => c.url().endsWith(`/rest/v1/rpc/${name}`));

async function makeRoyal(page: Page, db: Db) {
  const calls = await fake(page, db);
  await signedIn(page);
  await page.goto("/invitations/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page).toHaveURL(/\/studio\/edit\/\?id=aaaaaaaa-0000-4000-8000-/);
  return calls;
}

test("signed out: designs are free to explore; making one asks to sign in and comes back to it", async ({ page }) => {
  const db = newDb();
  await fake(page, db);
  await page.goto("/invitations/");
  await expect(page.getByTestId("studio-signin-note")).toBeVisible();
  await expect(page.getByTestId("use-royal-heritage")).toHaveText("Sign in & use");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page).toHaveURL(/\/login\/\?next=%2Finvitations%2F%3Fuse%3Droyal-heritage/);
  expect(db.invitations).toHaveLength(0);
  // An account invitation link without signing in asks to sign in, never shows anything.
  await page.goto(`/studio/edit/?id=aaaaaaaa-0000-4000-8000-000000000001`);
  await expect(page.getByTestId("builder-cloud-missing")).toContainText("Please sign in");
});

test("make, autosave to the account, reload on another visit: nothing lives only on the phone", async ({ page }) => {
  const db = newDb();
  const calls = await makeRoyal(page, db);
  const create = rpcCalls(calls, "create_invitation")[0];
  expect(create.headers()["authorization"]).toBe("Bearer test-access");
  expect(create.postDataJSON()).toMatchObject({ p_template: "royal-heritage" });
  await page.getByLabel("Bride's name · दुल्हन").fill("Anaya");
  await expect(page.getByTestId("builder-saved")).toContainText("✓ Saved to your account");
  expect(db.invitations[0].draft.nameA).toBe("Anaya");
  // Every save sends the time the database gave last (two phones never overwrite each other).
  const saves = rpcCalls(calls, "save_invitation_draft");
  expect(saves.length).toBeGreaterThanOrEqual(2);
  const seen = saves.map((c) => c.postDataJSON().p_seen as string);
  expect(new Set(seen).size).toBe(seen.length);
  expect(await page.evaluate(() => localStorage.getItem("dilo-invitations"))).toBeNull();
  await page.evaluate(() => localStorage.removeItem("dilo-invitations"));
  await page.reload();
  await expect(page.getByLabel("Bride's name · दुल्हन")).toHaveValue("Anaya");
  await page.goto("/invitations/");
  await expect(page.getByTestId("studio-mine-item")).toHaveCount(1);
  await expect(page.getByTestId("studio-mine-item")).toContainText("Anaya & Kabir");
  await expect(page.getByTestId("studio-mine-state")).toContainText("Saved in your account, not shared yet");
});

test("publish once, edit, publish again: the SAME link shows the new version on a guest's phone", async ({ page, browser }) => {
  const db = newDb();
  await makeRoyal(page, db);
  await expect(page.getByTestId("pkg-basic")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("builder-publish").click();
  await page.getByTestId("builder-loss-ok").click(); // Basic leaves some parts out, and says so first
  const url = await shareUrl(page);
  expect(url).toMatch(/\/i\/\?s=riya-kabir-000001$/);
  await expect(page.getByTestId("share-note")).toContainText("opens on every phone");
  await expect(page.getByTestId("pass-locked")).toBeVisible(); // Guest Pass needs Premium
  await page.getByTestId("share-close").click();
  await expect(page.getByTestId("builder-pub-state")).toContainText("Live version is up to date");

  const { g, ctx } = await guestPhone(browser, db);
  await g.goto(new URL(url).pathname + new URL(url).search);
  await g.getByTestId("inv-skip").click();
  await expect(g.getByTestId("inv-names")).toContainText("Riya");

  await page.getByLabel("Bride's name · दुल्हन").fill("Anaya");
  await expect(page.getByTestId("builder-pub-state")).toContainText("Changes not published");
  await page.getByTestId("builder-publish").click();
  await page.getByTestId("builder-loss-ok").click();
  await expect(page.getByTestId("share-url")).toHaveText(url);
  await expect(page.getByTestId("share-versions").locator("li")).toHaveCount(2);
  await g.reload();
  await g.getByTestId("inv-skip").click();
  await expect(g.getByTestId("inv-names")).toContainText("Anaya");
  expect(db.invitations).toHaveLength(1); // editing never makes a new invitation
  await ctx.close();
});

test("RSVP from a guest's phone reaches the owner; sending again updates it (Premium set by an admin)", async ({ page, browser }) => {
  const db = newDb();
  db.admin = true; // no payment yet: a DILO admin sets the package
  const calls = await makeRoyal(page, db);
  await page.getByTestId("pkg-premium").click();
  await expect(page.getByTestId("pkg-premium")).toHaveAttribute("aria-checked", "true");
  expect(rpcCalls(calls, "admin_set_invitation_package")[0].postDataJSON()).toMatchObject({ p_package: "premium" });
  await page.getByTestId("builder-publish").click();
  const url = await shareUrl(page);
  await page.getByTestId("share-close").click();

  const { g, calls: gc, ctx } = await guestPhone(browser, db);
  await g.goto(new URL(url).pathname + new URL(url).search);
  await g.getByTestId("inv-skip").click();
  const rsvp = g.getByTestId("inv-rsvp");
  await rsvp.getByRole("button", { name: /Attending/ }).click();
  await rsvp.getByTestId("inv-rsvp-name").fill("Asha");
  await rsvp.getByTestId("inv-rsvp-send").click();
  await expect(rsvp.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  await rsvp.getByTestId("inv-rsvp-name").fill("Asha Verma");
  await rsvp.getByTestId("inv-rsvp-send").click();
  await expect(rsvp.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  const sent = rpcCalls(gc, "submit_invitation_rsvp");
  expect(sent).toHaveLength(2);
  expect(sent[0].headers()["authorization"]).toBeUndefined(); // guests need no account
  expect(sent[0].postDataJSON().p_guest_key).toBe(sent[1].postDataJSON().p_guest_key);
  expect(db.rsvps).toHaveLength(1);

  await page.getByTestId("builder-share").click();
  await expect(page.getByTestId("share-replies").locator("li")).toHaveCount(1);
  await expect(page.getByTestId("share-replies")).toContainText("Asha Verma");
  await ctx.close();
});

test("a customer can't change their own package; Basic has no RSVP on the public page", async ({ page, browser }) => {
  const db = newDb();
  const calls = await makeRoyal(page, db);
  await expect(page.getByTestId("builder-pkg-note")).toContainText("Your package: Basic");
  await expect(page.getByTestId("pkg-premium")).toBeDisabled();
  expect(rpcCalls(calls, "admin_set_invitation_package")).toHaveLength(0);
  await page.getByTestId("builder-publish").click();
  await page.getByTestId("builder-loss-ok").click();
  const url = await shareUrl(page);
  const { g, ctx } = await guestPhone(browser, db);
  await g.goto(new URL(url).pathname + new URL(url).search);
  await g.getByTestId("inv-skip").click();
  await expect(g.getByTestId("inv-names")).toBeVisible();
  await expect(g.getByTestId("inv-rsvp")).toHaveCount(0);
  await ctx.close();
});

test("photos go to private storage; the invitation keeps only the path; guests see them after publishing", async ({ page, browser }) => {
  const db = newDb();
  db.admin = true;
  await makeRoyal(page, db);
  await page.getByTestId("pkg-premium").click();
  await expect(page.getByTestId("pkg-premium")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("builder-cover-photo").setInputFiles({ name: "us.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByTestId("builder-saved")).toContainText("✓ Saved to your account");
  expect(db.storage).toHaveLength(1);
  expect(db.storage[0]).toMatch(/^inv\/aaaaaaaa-0000-4000-8000-000000000001\/p-[0-9a-f]{16}\.(jpg|png|webp)$/);
  expect(db.media).toEqual(db.storage);
  await expect.poll(() => db.invitations[0].draft.coverPhoto).toBe(db.storage[0]);
  expect(JSON.stringify(db.invitations[0].draft)).not.toContain("data:");
  await expect(page.getByTestId("builder-preview").getByTestId("inv-cover-photo")).toHaveAttribute("src", /\/storage\/v1\/object\/sign\/invite-media\/inv\//);

  await page.getByTestId("builder-publish").click();
  const url = await shareUrl(page);
  const { g, ctx } = await guestPhone(browser, db);
  await g.goto(new URL(url).pathname + new URL(url).search);
  await g.getByTestId("inv-skip").click();
  await expect(g.getByTestId("inv-cover-photo")).toHaveAttribute("src", /\/storage\/v1\/object\/sign\/invite-media\//);
  await ctx.close();
});

test("changed on another phone: the save is refused with a clear message, never overwritten", async ({ page }) => {
  const db = newDb();
  await makeRoyal(page, db);
  await page.getByLabel("Bride's name · दुल्हन").fill("Anaya");
  await expect(page.getByTestId("builder-saved")).toContainText("✓ Saved to your account");
  db.invitations[0].draft_updated_at = tick(); // the other phone saved
  db.invitations[0].draft = { ...db.invitations[0].draft, nameA: "Meera" };
  await page.getByLabel("Bride's name · दुल्हन").fill("Anaya R");
  await expect(page.getByTestId("builder-error")).toContainText("changed on another device");
  await expect(page.getByTestId("builder-error").getByRole("button", { name: "Reload" })).toBeVisible();
  expect(db.invitations[0].draft.nameA).toBe("Meera");
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(page.getByLabel("Bride's name · दुल्हन")).toHaveValue("Meera");
});

test("someone else's invitation can't be opened for editing", async ({ page }) => {
  const db = newDb();
  db.invitations.push({ id: "bbbbbbbb-0000-4000-8000-000000000001", owner_id: OTHER, slug: "not-mine-000001", template_id: "royal-heritage", package_id: "basic", draft: { nameA: "Secret" }, draft_updated_at: tick(), current_version: null, published_at: null });
  await fake(page, db);
  await signedIn(page);
  await page.goto("/studio/edit/?id=bbbbbbbb-0000-4000-8000-000000000001");
  await expect(page.getByTestId("builder-cloud-missing")).toContainText("isn't in your account");
  await expect(page.getByText("Secret")).toHaveCount(0);
  await page.goto("/studio/view/?id=bbbbbbbb-0000-4000-8000-000000000001");
  await expect(page.getByText("This invitation isn't in your account")).toBeVisible();
  // and its unpublished draft is not on the public link either
  await page.goto("/i/?s=not-mine-000001");
  await expect(page.getByTestId("public-missing")).toBeVisible();
});

test("an invitation made on this phone before signing in can be saved to the account", async ({ page }) => {
  const db = newDb();
  await fake(page, db);
  await signedIn(page);
  await page.addInitScript(() => {
    if (localStorage.getItem("dilo-invitations")) return;
    localStorage.setItem("dilo-invitations", JSON.stringify([{ id: "inv-old1", occasion: "wedding", template: "royal-heritage", nameA: "Tara", nameB: "Dev", age: "", hosts: "", message: "", date: "2027-02-12", time: "19:00", venueName: "Umaid Bhawan", venueAddress: "", mapLink: "", events: [], closing: "", signOff: "", coverPhoto: "data:image/png;base64,AAAA", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z" }]));
  });
  await page.goto("/invitations/");
  await expect(page.getByTestId("studio-drafts")).toContainText("On this phone");
  await page.getByTestId("studio-move").click();
  await expect(page.getByTestId("studio-note")).toContainText("is now in your account");
  await expect(page.getByTestId("studio-mine-item")).toContainText("Tara & Dev");
  expect(db.invitations[0].draft).toMatchObject({ nameA: "Tara", nameB: "Dev", venueName: "Umaid Bhawan", coverPhoto: "" });
  expect(JSON.stringify(db.invitations[0].draft)).not.toContain("data:");
  await expect(page.getByTestId("studio-draft")).toHaveCount(1); // the phone copy is untouched
});

// ── 0008: Guest Pass, unpublish, delete ──

async function premiumPublished(page: Page, db: Db, withEvents = false) {
  db.admin = true;
  const calls = await makeRoyal(page, db);
  await page.getByTestId("pkg-premium").click();
  await expect(page.getByTestId("pkg-premium")).toHaveAttribute("aria-checked", "true");
  if (withEvents) await expect.poll(() => (db.invitations[0].draft.events as unknown[] | undefined)?.length ?? 0).toBeGreaterThan(1);
  await page.getByTestId("builder-publish").click();
  return { calls, url: await shareUrl(page) };
}

test("Guest Pass in the account: a family's link shows their name and only their functions; their reply shows next to them", async ({ page, browser }) => {
  const db = newDb();
  const { calls } = await premiumPublished(page, db, true);
  const pass = page.getByTestId("guest-pass");
  const events = db.versions[0].content.events as { id: string; name: string }[];
  expect(events.length).toBeGreaterThan(1);
  await pass.getByTestId("pass-name").fill("Sharma family");
  await pass.getByTestId("pass-fn").first().uncheck({ force: true }); // not invited to the first function
  await pass.getByTestId("pass-add").click();
  await expect(pass.getByTestId("pass-item")).toHaveCount(1);
  await expect(pass.getByTestId("pass-status")).toHaveText("Not opened");
  const add = rpcCalls(calls, "add_guest_passes")[0].postDataJSON();
  expect(add).toMatchObject({ p_names: ["Sharma family"], p_seats: 2 });
  expect(add.p_events).toEqual(events.slice(1).map((e) => e.id));
  expect(add.p_code).toBeUndefined(); // the code is made on the server
  const href = (await pass.getByTestId("pass-open").getAttribute("href"))!;
  expect(href).toMatch(/\/i\/\?s=riya-kabir-000001&g=sharmafamily-[a-z0-9]{8}$/);

  const { g, calls: gc, ctx } = await guestPhone(browser, db);
  await g.goto(href);
  await expect(g.getByTestId("inv-for-cover")).toContainText("Sharma family");
  await g.getByTestId("inv-skip").click();
  await expect(g.getByText(events[0].name, { exact: true })).toHaveCount(0);
  const rsvp = g.getByTestId("inv-rsvp");
  await rsvp.getByRole("button", { name: /Attending/ }).click();
  await expect(rsvp.getByTestId("inv-seats")).toContainText("up to 2");
  await rsvp.getByTestId("inv-rsvp-send").click();
  await expect(rsvp.getByTestId("inv-rsvp-status")).toContainText("Sent to the family");
  const sent = rpcCalls(gc, "submit_guest_pass_rsvp")[0];
  expect(sent.headers()["authorization"]).toBeUndefined();
  expect(sent.postDataJSON()).toMatchObject({ p_code: href.split("g=")[1], p_name: "Sharma family" });

  // A guessed code opens nothing.
  await g.goto(href.replace(/g=.*$/, "g=sharmafamily-aaaaaaaa"));
  await expect(g.getByTestId("public-missing")).toContainText("personal link isn't active");

  await page.getByTestId("share-close").click();
  await page.getByTestId("builder-share").click();
  await expect(page.getByTestId("guest-pass").getByTestId("pass-status")).toContainText("Replied: coming (1)");
  await expect(page.getByTestId("pass-summary")).toContainText("1 family · 1 opened · 1 replied");

  // Switch the link off: the family's page shows nothing.
  await page.getByTestId("pass-toggle").click();
  await expect(page.getByTestId("pass-status")).toHaveText("Link off");
  await g.goto(href);
  await expect(g.getByTestId("public-missing")).toContainText("personal link isn't active");
  await ctx.close();
});

test("take the link down: guests see nothing; publishing again brings back the same link", async ({ page, browser }) => {
  const db = newDb();
  const { url } = await premiumPublished(page, db);
  const path = new URL(url).pathname + new URL(url).search;
  await page.getByTestId("share-down-ask").click();
  await page.getByTestId("share-down-ok").click();
  await expect(page.getByTestId("share-panel")).toHaveCount(0);
  await expect(page.getByTestId("builder-pub-state")).toContainText("Not published yet");
  expect(db.invitations[0].current_version).toBeNull();
  const { g, ctx } = await guestPhone(browser, db);
  await g.goto(path);
  await expect(g.getByTestId("public-missing")).toBeVisible();
  await page.getByTestId("builder-publish").click();
  await expect(page.getByTestId("share-url")).toHaveText(url);
  await g.reload();
  await g.getByTestId("inv-skip").click();
  await expect(g.getByTestId("inv-names")).toContainText("Riya");
  await ctx.close();
});

test("delete from My invitations: asks first, removes photos through Storage, then the invitation", async ({ page }) => {
  const db = newDb();
  db.admin = true;
  const calls = await makeRoyal(page, db);
  await page.getByTestId("pkg-premium").click();
  await expect(page.getByTestId("pkg-premium")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("builder-cover-photo").setInputFiles({ name: "us.png", mimeType: "image/png", buffer: PNG });
  await expect.poll(() => db.storage.length).toBe(1);
  await page.getByTestId("builder-publish").click();
  await shareUrl(page);
  await page.goto("/invitations/");
  await expect(page.getByTestId("studio-mine-item")).toHaveCount(1);
  await page.getByTestId("studio-mine-delete").click();
  await expect(page.getByTestId("studio-mine-delete-ask")).toContainText("every family's link will stop working");
  await page.getByRole("button", { name: "No, keep it" }).click();
  expect(db.invitations).toHaveLength(1);
  await page.getByTestId("studio-mine-delete").click();
  await page.getByTestId("studio-mine-delete-ok").click();
  await expect(page.getByTestId("studio-note")).toContainText("Deleted Riya & Kabir");
  await expect(page.getByTestId("studio-mine-item")).toHaveCount(0);
  expect(db.invitations).toHaveLength(0);
  expect(db.storage).toHaveLength(0);
  const del = calls.find((c) => c.method() === "DELETE" && c.url().endsWith("/storage/v1/object/invite-media"))!;
  expect(del.headers()["authorization"]).toBe("Bearer test-access");
});
