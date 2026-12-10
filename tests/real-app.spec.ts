import { createHash } from "node:crypto";
import { expect, test, type Page, type Request } from "@playwright/test";

// Step 2b: a real account on the live build (site/) uses the database instead of the demo people.
// Supabase is FAKED here with a tiny in-memory database — tests never reach the real project.
const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const ME = "11111111-1111-1111-1111-111111111111";
const CID = "22222222-2222-2222-2222-222222222222";
const EID = "33333333-3333-3333-3333-333333333333";
const RAVI = "44444444-4444-4444-4444-444444444444";
const TOKEN = "0a1b2c3d4e5f60718293a4b5";
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", "base64");

type Row = Record<string, unknown>;

async function realAccount(page: Page, opts: { failCreate?: string; signedIn?: boolean; seed?: (db: Record<string, Row[]>) => void } = {}) {
  const db: Record<string, Row[]> = {
    communities: [], memberships: [], events: [], wishes: [], contributions: [], activity: [], blocks: [],
    profiles: [{ id: ME, display_name: "Sunita Sharma", bio: null }],
    profile_private: [{ birthday_day: null, birthday_month: null, share_birthday: false, anonymous_default: false }],
    notifications: [{ id: 1, text: "Welcome to DILO!", href: null, read: false, created_at: new Date().toISOString() }],
  };
  db.invite_links = []; db.join_requests = []; db.storage = []; db.thank_cards = [];
  opts.seed?.(db);
  const calls: Request[] = [];
  const now = () => new Date().toISOString();
  await page.addInitScript(([uid, signedIn]) => {
    localStorage.setItem("dilo-tours", JSON.stringify({ [uid as string]: ["home", "event", "community", "profile"] }));
    if (signedIn) localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "sunita@example.com" } }));
  }, [ME, opts.signedIn ?? true]);
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request(); calls.push(r);
    const path = new URL(r.url()).pathname;
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    const args = () => (r.postData() ? r.postDataJSON() : {});
    if (path === "/auth/v1/logout") return route.fulfill({ status: 204, body: "" });
    // Signed photo links need no login (the token in the link is the permission), like the real Storage.
    const signed = path.match(/^\/storage\/v1\/object\/sign\/photos\/(.+)$/);
    if (signed && r.method() === "GET") {
      if (!db.storage.some((o) => o.name === decodeURIComponent(signed[1]))) return route.fulfill({ status: 404, body: "" });
      return route.fulfill({ status: 200, contentType: "image/png", headers: { "access-control-allow-origin": "*" }, body: PNG });
    }
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    const signedIn = r.headers()["authorization"] === "Bearer test-access";
    if (rpc === "invite_info") {
      // Visitors may call this one (no Authorization header, publishable key only).
      const l = db.invite_links.find((x) => x.token_hash === sha(String(args().p_token)));
      const c = l && db.communities.find((x) => x.id === l.community_id);
      if (!l || !c) return json([]);
      return json([{ community_id: c.id, name: c.name, type: c.type, status: l.revoked ? "revoked" : "ok",
        is_member: signedIn && db.memberships.some((m) => m.community_id === c.id && m.user_id === ME),
        requested: signedIn && db.join_requests.some((q) => q.community_id === c.id && q.user_id === ME) }]);
    }
    if (!signedIn) return json({ message: "JWT expired" }, 401);
    const up = path.match(/^\/storage\/v1\/object\/photos\/(.+)$/);
    if (up && r.method() === "POST") { db.storage.push({ name: decodeURIComponent(up[1]), type: r.headers()["content-type"], size: r.postDataBuffer()?.length ?? 0 }); return json({ Key: `photos/${up[1]}` }); }
    if (up && r.method() === "DELETE") { db.storage = db.storage.filter((o) => o.name !== decodeURIComponent(up[1])); return json({}); }
    if (path === "/storage/v1/object/sign/photos") {
      return json((args().paths as string[]).map((p) => ({ path: p, error: db.storage.some((o) => o.name === p) ? null : "not found", signedURL: `/object/sign/photos/${p}?token=t` })));
    }
    if (rpc === "thank_card") return json(db.thank_cards.filter((x) => x.wish === args().p_wish));
    if (rpc === "create_invite") {
      db.invite_links.unshift({ id: "55555555-5555-5555-5555-555555555555", token_hash: sha(TOKEN), community_id: args().p_community, created_by: ME, expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(), max_uses: 25, uses: 0, revoked: false });
      return json(TOKEN);
    }
    if (rpc === "revoke_invite") { for (const l of db.invite_links) if (l.id === args().p_link) l.revoked = true; return route.fulfill({ status: 204, body: "" }); }
    if (rpc === "request_to_join") { db.join_requests.push({ id: "66666666-6666-6666-6666-666666666666", community_id: CID, user_id: ME, note: args().p_note }); return json("66666666-6666-6666-6666-666666666666"); }
    if (rpc === "pending_requests") return json(db.join_requests.filter((q) => q.community_id === args().p_community).map((q) => ({ request_id: q.id, user_id: q.user_id, display_name: q.display_name, note: q.note, created_at: now() })));
    if (rpc === "decide_request") {
      const q = db.join_requests.find((x) => x.id === args().p_request)!;
      db.join_requests = db.join_requests.filter((x) => x !== q);
      if (args().p_approve) { db.memberships.push({ community_id: q.community_id, user_id: q.user_id, role: "member" }); db.profiles.push({ id: q.user_id, display_name: q.display_name, bio: null }); }
      return route.fulfill({ status: 204, body: "" });
    }
    if (rpc === "create_community") {
      if (opts.failCreate) return json({ message: opts.failCreate }, 400);
      const a = args();
      db.communities.push({ id: CID, name: a.p_name, type: a.p_type, description: a.p_description, city: a.p_city, suspended: false });
      db.memberships.push({ community_id: CID, user_id: ME, role: "owner" });
      db.activity.unshift({ id: 1, community_id: CID, event_id: null, text: "The community was created.", created_at: now() });
      return json(CID);
    }
    if (rpc === "create_event") {
      const a = args();
      db.events.push({ id: EID, community_id: a.p_community, kind: a.p_kind, title: a.p_title, event_date: a.p_date, dream: a.p_dream, goal: a.p_goal, created_by: ME, for_person: a.p_for, surprise: a.p_surprise, revealed_at: null, celebrated_at: null, removed: false });
      return json(EID);
    }
    if (rpc === "contributions_for") {
      const a = args();
      return json(db.contributions.filter((c) => c.event_id === a.p_event).map((c) => ({ id: c.id, shown_name: "Sunita Sharma", is_mine: true, wish_id: c.wish_id, message: c.message, anonymous: c.anonymous, status: "self_reported", created_at: now() })));
    }
    if (rpc === "record_contribution") {
      const a = args();
      db.contributions.push({ id: `c${db.contributions.length + 1}0000000-0000-0000-0000-000000000000`, event_id: a.p_event, wish_id: a.p_wish, message: a.p_message, anonymous: a.p_anonymous });
      return json("ok");
    }
    if (rpc === "set_wish_fulfilled") {
      const a = args();
      for (const w of db.wishes) if (w.id === a.p_wish) w.fulfilled_at = a.p_on ? now() : null;
      return route.fulfill({ status: 204, body: "" });
    }
    const table = path.replace("/rest/v1/", "");
    if (r.method() === "GET" && db[table]) return json(db[table]);
    if (r.method() === "POST" && table === "wishes") {
      db.wishes.push({ id: `w${db.wishes.length + 1}000000-0000-0000-0000-000000000000`, fulfilled_at: null, ...args() });
      return route.fulfill({ status: 201, body: "" });
    }
    const patchOne = r.method() === "PATCH" && ["communities", "events", "profiles"].includes(table);
    if (patchOne) {
      const id = new URL(r.url()).searchParams.get("id")!.replace("eq.", "");
      const row = db[table].find((x) => x.id === id);
      if (row) Object.assign(row, args());
      return r.headers()["prefer"] === "return=representation" ? json(row ? [row] : []) : route.fulfill({ status: 204, body: "" });
    }
    if (r.method() === "PATCH" && table === "notifications") { for (const n of db.notifications) n.read = true; return route.fulfill({ status: 204, body: "" }); }
    return json({ message: "not faked" }, 404);
  });
  return { db, calls };
}

const rpcCall = (calls: Request[], name: string) => calls.find((c) => c.url().endsWith(`/rest/v1/rpc/${name}`));

test.describe("live site, real account", () => {
  test.use({ baseURL: "http://localhost:4174" });

  test("no demo people: my own empty DILO, honest banner", async ({ page }) => {
    await realAccount(page);
    await page.goto("/signin/");
    await expect(page).toHaveURL(/\/home\/$/);
    await expect(page.getByTestId("real-banner")).toHaveText("EARLY VERSION · Your real account");
    await expect(page.getByText(/Priya|Sharma Family|Anjali/)).toHaveCount(0);
    await page.goto("/communities/");
    await expect(page.getByText("Sharma Family")).toHaveCount(0);
  });

  test("create a community, a celebration, a wish; say I gave; the wish comes true", async ({ page }) => {
    const { db, calls } = await realAccount(page);
    await page.goto("/communities/new/");
    await page.getByLabel("Community name").fill("Verma Parivar");
    await page.getByRole("button", { name: "Create community" }).click();
    await expect(page).toHaveURL(new RegExp(`/community/\\?id=${CID}`));
    await expect(page.getByRole("heading", { name: "Verma Parivar" }).first()).toBeVisible();
    const cc = rpcCall(calls, "create_community")!;
    expect(cc.postDataJSON()).toMatchObject({ p_name: "Verma Parivar", p_type: "Family" });
    expect(cc.headers()["authorization"]).toBe("Bearer test-access");

    await page.goto("/celebrate/birthday/");
    await page.getByLabel("Celebration name").fill("Dadi's 80th Birthday");
    await page.getByLabel("Date").fill("2027-05-10");
    await page.getByLabel("Dream wish").fill("A family lunch together");
    await page.getByLabel("Estimated budget").fill("20000");
    await page.getByRole("button", { name: /Create birthday dream/ }).click();
    await expect(page).toHaveURL(new RegExp(`/event/\\?id=${EID}`));
    expect(rpcCall(calls, "create_event")!.postDataJSON()).toMatchObject({ p_community: CID, p_kind: "birthday", p_title: "Dadi's 80th Birthday", p_date: "2027-05-10", p_goal: 20000, p_surprise: false });

        await page.getByRole("button", { name: "+ Add a wish" }).click();
    await page.getByLabel("Wish", { exact: true }).fill("Reading glasses");
    await page.getByLabel("Estimated cost (₹)").fill("3000");
    await page.getByRole("button", { name: "Add wish" }).click();
    await expect(page.getByTestId("wish").filter({ hasText: "Reading glasses" })).toBeVisible();
    expect(db.wishes[0]).toMatchObject({ event_id: EID, title: "Reading glasses", cost: 3000 });

    await page.getByRole("button", { name: /I gave/ }).click();
    await page.getByLabel("A short message (optional)").fill("Happy birthday Dadi");
    await page.getByRole("button", { name: "Save · सहेजें" }).click();
    await expect(page.getByTestId("contribution").filter({ hasText: "Happy birthday Dadi" })).toBeVisible();
    expect(rpcCall(calls, "record_contribution")!.postDataJSON()).toMatchObject({ p_event: EID, p_message: "Happy birthday Dadi", p_anonymous: false });
    // DILO records who gave, never money: no amount is ever sent.
    expect(JSON.stringify(rpcCall(calls, "record_contribution")!.postDataJSON())).not.toMatch(/amount/);

    await page.getByTestId("wish").filter({ hasText: "Reading glasses" }).getByRole("button", { name: "Mark covered" }).click();
    await expect(page.getByTestId("wish").filter({ hasText: "Reading glasses" })).toContainText("Covered");
    expect(rpcCall(calls, "set_wish_fulfilled")!.postDataJSON()).toEqual({ p_wish: db.wishes[0].id, p_on: true });

    // it is still there after a reload (it lives in the database, not in this tab)
    await page.reload();
    await expect(page.getByTestId("wish").filter({ hasText: "Reading glasses" })).toContainText("Covered");
  });

  test("the database's friendly message is shown when it says no", async ({ page }) => {
    await realAccount(page, { failCreate: "Daily limit reached: 5 new communities a day. Please try tomorrow." });
    await page.goto("/communities/new/");
    await page.getByLabel("Community name").fill("One More Group");
    await page.getByRole("button", { name: "Create community" }).click();
    await expect(page.locator("main [role=alert]").filter({ hasText: "Daily limit reached" })).toBeVisible();
  });

  test("signing out goes to the email login; no demo people on the live site", async ({ page }) => {
    await realAccount(page);
    await page.goto("/profile/");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login\//);
    await expect(page.getByRole("button", { name: /^Priya Sharma/ })).toHaveCount(0);
    await expect(page.getByTestId("demo-banner")).toHaveCount(0);
  });

  test("invite link: create, share on WhatsApp, switch off", async ({ page }) => {
    const { calls } = await realAccount(page, { seed: (db) => {
      db.communities.push({ id: CID, name: "Verma Parivar", type: "Family", description: null, city: null, suspended: false });
      db.memberships.push({ community_id: CID, user_id: ME, role: "owner" });
    } });
    await page.goto(`/community/invite/?id=${CID}`);
    await page.getByRole("button", { name: "Create new invite link" }).click();
    await expect(page.getByTestId("invite-code")).toHaveText(TOKEN);
    expect(rpcCall(calls, "create_invite")!.postDataJSON()).toEqual({ p_community: CID, p_days: 7 });
    const wa = await page.getByRole("link", { name: "Share on WhatsApp" }).getAttribute("href");
    expect(decodeURIComponent(wa!)).toContain(`/join/?code=${TOKEN}`);
    await expect(page.getByText("Demo: links work")).toHaveCount(0);

    // after a refresh in another tab the code is gone from this phone: it is not shown again
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.getByTestId("invite-code-hidden")).toBeVisible();
    await expect(page.getByRole("link", { name: "Share on WhatsApp" })).toHaveCount(0);

    await page.getByRole("button", { name: "Switch off this link" }).click();
    await expect(page.getByTestId("old-link")).toContainText("Switched off");
    expect(rpcCall(calls, "revoke_invite")!.postDataJSON()).toEqual({ p_link: "55555555-5555-5555-5555-555555555555" });
  });

  const invited = (db: Record<string, Row[]>) => {
    db.communities.push({ id: CID, name: "Verma Parivar", type: "Family", description: null, city: null, suspended: false });
    db.invite_links.push({ id: "55555555-5555-5555-5555-555555555555", token_hash: sha(TOKEN), community_id: CID, revoked: false });
  };

  test("a visitor with the link sees only the community name and is sent to the real login", async ({ page }) => {
    const { calls } = await realAccount(page, { signedIn: false, seed: invited });
    await page.goto(`/join/?code=${TOKEN}`);
    await expect(page.getByRole("heading", { name: "Verma Parivar" })).toBeVisible();
    expect(rpcCall(calls, "invite_info")!.headers()["authorization"]).toBeUndefined();
    await expect(page.getByRole("link", { name: "Sign in to ask to join" })).toHaveAttribute("href", `/login/?next=${encodeURIComponent(`/join/?code=${TOKEN}`)}`);
  });

  test("a signed-in person asks to join with a note; the request waits", async ({ page }) => {
    const { calls } = await realAccount(page, { seed: invited });
    await page.goto(`/join/?code=${TOKEN}`);
    await page.getByRole("textbox").fill("Sunita, Priya ki bhabhi");
    await page.getByRole("button", { name: "Request to join" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Request sent" })).toBeVisible();
    expect(rpcCall(calls, "request_to_join")!.postDataJSON()).toEqual({ p_token: TOKEN, p_note: "Sunita, Priya ki bhabhi" });
  });

  test("a wrong or switched-off link says so", async ({ page }) => {
    await realAccount(page, { seed: (db) => { invited(db); db.invite_links[0].revoked = true; } });
    await page.goto(`/join/?code=${TOKEN}`);
    await expect(page.getByTestId("invite-invalid")).toContainText("switched off");
    await page.goto("/join/?code=ffffffffffffffffffffffff");
    await expect(page.getByTestId("invite-invalid")).toContainText("isn't valid");
  });

  test("the owner sees who asked (name + note) and approves", async ({ page }) => {
    const { calls } = await realAccount(page, { seed: (db) => {
      db.communities.push({ id: CID, name: "Verma Parivar", type: "Family", description: null, city: null, suspended: false });
      db.memberships.push({ community_id: CID, user_id: ME, role: "owner" });
      db.join_requests.push({ id: "77777777-7777-7777-7777-777777777777", community_id: CID, user_id: RAVI, display_name: "Ravi Kumar", note: "Sunita's cousin" });
    } });
    await page.goto(`/community/members/?id=${CID}`);
    await expect(page.getByTestId("join-note")).toContainText("Sunita's cousin");
    await expect(page.getByText("Ravi Kumar").first()).toBeVisible();
    await page.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Ravi is now a member" })).toBeVisible();
    expect(rpcCall(calls, "decide_request")!.postDataJSON()).toEqual({ p_request: "77777777-7777-7777-7777-777777777777", p_approve: true });
  });

  const owned = (db: Record<string, Row[]>) => {
    db.communities.push({ id: CID, name: "Verma Parivar", type: "Family", description: null, city: null, suspended: false, cover_path: null, photo_path: null });
    db.memberships.push({ community_id: CID, user_id: ME, role: "owner" });
  };
  const pick = async (page: Page, label: string) => {
    const chooser = page.waitForEvent("filechooser");
    await page.getByLabel(label, { exact: true }).click();
    await (await chooser).setFiles({ name: "x.png", mimeType: "image/png", buffer: PNG });
  };

  test("photos: a new community cover goes to private storage and comes back through a signed link", async ({ page }) => {
    const { db, calls } = await realAccount(page);
    await page.goto("/communities/new/");
    await page.getByLabel("Community name").fill("Verma Parivar");
    await pick(page, "Add cover photo");
    await page.getByRole("button", { name: "Create community" }).click();
    await expect(page).toHaveURL(new RegExp(`/community/\\?id=${CID}`));
    await expect.poll(() => db.communities[0]?.cover_path).toMatch(new RegExp(`^c/${CID}/cover-[0-9a-f]{16}\\.(png|jpg)$`));
    expect(db.storage.map((o) => o.name)).toEqual([db.communities[0].cover_path]);
    expect(db.storage[0].size).toBeLessThanOrEqual(200 * 1024);
    const upload = calls.find((c) => c.url().includes("/storage/v1/object/photos/"))!;
    expect(upload.headers()["authorization"]).toBe("Bearer test-access");
    await page.reload();
    await expect(page.getByTestId("cover-image").first()).toHaveAttribute("src", new RegExp(`/storage/v1/object/sign/photos/c/${CID}/cover-`));
  });

  test("photos: changing my profile photo saves it in my folder and removes the old one", async ({ page }) => {
    const { db } = await realAccount(page, { seed: (d) => { d.storage.push({ name: `${ME}/avatar-old.jpg` }); d.profiles[0].avatar_path = `${ME}/avatar-old.jpg`; } });
    await page.goto("/profile/");
    await page.getByTestId("profile-photo-input").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
    await expect.poll(() => db.profiles[0].avatar_path).toMatch(new RegExp(`^${ME}/avatar-[0-9a-f]{16}\\.`));
    await expect.poll(() => db.storage.map((o) => o.name).includes(`${ME}/avatar-old.jpg`)).toBe(false);
    await expect(page.getByText("Photo updated.")).toBeVisible();
  });

  test("photos: 'I gave' with my photo (ticked) uploads it to my folder; the wish person's card shows it", async ({ page }) => {
    const { db, calls } = await realAccount(page, { seed: (d) => {
      owned(d);
      d.events.push({ id: EID, community_id: CID, kind: "birthday", title: "Dadi's 80th", event_date: "2027-05-10", dream: "Lunch", goal: 5000, created_by: ME, for_person: null, surprise: false, revealed_at: null, celebrated_at: null, removed: false });
      d.wishes.push({ id: "w1000000-0000-0000-0000-000000000000", event_id: EID, title: "Glasses", cost: 3000, priority: "high", link: null, position: 1, fulfilled_at: null });
    } });
    await page.goto(`/event/?id=${EID}`);
    await page.getByRole("button", { name: /I gave/ }).click();
    await page.getByTestId("giver-photo").setInputFiles({ name: "selfie.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByTestId("photo-consent")).toBeChecked();
    await page.getByRole("button", { name: "Save · सहेजें" }).click();
    await expect.poll(() => rpcCall(calls, "record_contribution")?.postDataJSON()).toMatchObject({ p_event: EID, p_show_photo: true });
    const path = rpcCall(calls, "record_contribution")!.postDataJSON().p_photo_path as string;
    expect(path).toMatch(new RegExp(`^${ME}/gift-[0-9a-f]{16}\\.`));
    expect(db.storage.some((o) => o.name === path)).toBe(true);

    // the wish comes true; the card (from the database) shows the photo, and an anonymous giver without one
    db.wishes[0].fulfilled_at = new Date().toISOString();
    db.thank_cards.push({ wish: "w1000000-0000-0000-0000-000000000000", giver_key: ME, name: "Sunita", photo_path: path, giver: ME });
    db.thank_cards.push({ wish: "w1000000-0000-0000-0000-000000000000", giver_key: "anon-1", name: "A well-wisher", photo_path: null, giver: null });
    await page.goto("/thanks/?wish=w1000000-0000-0000-0000-000000000000");
    await expect(page.getByTestId("giver")).toHaveCount(2);
    await expect(page.getByTestId("giver").filter({ hasText: "Sunita" }).locator("img")).toHaveAttribute("src", new RegExp(`/object/sign/photos/${ME}/gift-`));
    await expect(page.getByTestId("giver").filter({ hasText: "A well-wisher" }).locator("img")).toHaveCount(0);
    await expect(page.getByTestId("thank-card-image")).toHaveAttribute("src", /^data:image\/png;base64,/); // the card can still be saved as an image
  });

  test("photos: an anonymous 'I gave' never uploads a photo", async ({ page }) => {
    const { db, calls } = await realAccount(page, { seed: (d) => {
      owned(d);
      d.events.push({ id: EID, community_id: CID, kind: "birthday", title: "Dadi's 80th", event_date: "2027-05-10", dream: "Lunch", goal: 5000, created_by: ME, for_person: null, surprise: false, revealed_at: null, celebrated_at: null, removed: false });
    } });
    await page.goto(`/event/?id=${EID}`);
    await page.getByRole("button", { name: /I gave/ }).click();
    await page.getByTestId("giver-photo").setInputFiles({ name: "selfie.png", mimeType: "image/png", buffer: PNG });
    await page.getByText("Show as Anonymous to others").click();
    await page.getByRole("button", { name: "Save · सहेजें" }).click();
    await expect.poll(() => rpcCall(calls, "record_contribution")?.postDataJSON()).toMatchObject({ p_anonymous: true, p_photo_path: null, p_show_photo: false });
    expect(db.storage).toHaveLength(0);
  });

  test("photos: the organiser's new event photo is made small and saved in the event folder; others get a clear message", async ({ page }) => {
    const ev = (by: string) => (d: Record<string, Row[]>) => {
      owned(d);
      d.events.push({ id: EID, community_id: CID, kind: "birthday", title: "Dadi's 80th", event_date: "2027-05-10", dream: "Lunch", goal: 5000, created_by: by, for_person: null, surprise: false, revealed_at: null, celebrated_at: null, removed: false, photo_path: null, invitation_path: null });
    };
    const { db } = await realAccount(page, { seed: ev(ME) });
    await page.goto(`/event/?id=${EID}`);
    await page.getByTestId("photo-input").setInputFiles({ name: "dadi.png", mimeType: "image/png", buffer: PNG });
    await expect.poll(() => db.events[0].photo_path).toMatch(new RegExp(`^e/${EID}/photo-[0-9a-f]{16}\\.`));
    expect(db.storage.every((o) => (o.size as number) <= 200 * 1024)).toBe(true);
  });

  test("photos: a member who didn't add the celebration can't change its photo", async ({ page }) => {
    const { db } = await realAccount(page, { seed: (d) => {
      owned(d); d.memberships[0].role = "member"; // a plain member (owners and admins are organisers too)
      d.events.push({ id: EID, community_id: CID, kind: "birthday", title: "Dadi's 80th", event_date: "2027-05-10", dream: "Lunch", goal: 5000, created_by: "a2000000-0000-0000-0000-000000000000", for_person: null, surprise: false, revealed_at: null, celebrated_at: null, removed: false, photo_path: null, invitation_path: null });
    } });
    await page.goto(`/event/?id=${EID}`);
    await page.getByTestId("photo-input").setInputFiles({ name: "dadi.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByRole("alert").filter({ hasText: "Only the organisers" })).toBeVisible();
    expect(db.storage).toHaveLength(0);
    expect(db.events[0].photo_path).toBeNull();
  });
});
