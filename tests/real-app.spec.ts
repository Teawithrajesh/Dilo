import { expect, test, type Page, type Request } from "@playwright/test";

// Step 2b: a real account on the live build (site/) uses the database instead of the demo people.
// Supabase is FAKED here with a tiny in-memory database — tests never reach the real project.
const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const ME = "11111111-1111-1111-1111-111111111111";
const CID = "22222222-2222-2222-2222-222222222222";
const EID = "33333333-3333-3333-3333-333333333333";

type Row = Record<string, unknown>;

async function realAccount(page: Page, opts: { failCreate?: string } = {}) {
  const db: Record<string, Row[]> = {
    communities: [], memberships: [], events: [], wishes: [], contributions: [], activity: [], blocks: [],
    profiles: [{ id: ME, display_name: "Sunita Sharma", bio: null }],
    profile_private: [{ birthday_day: null, birthday_month: null, share_birthday: false, anonymous_default: false }],
    notifications: [{ id: 1, text: "Welcome to DILO!", href: null, read: false, created_at: new Date().toISOString() }],
  };
  const calls: Request[] = [];
  const now = () => new Date().toISOString();
  await page.addInitScript((uid) => {
    localStorage.setItem("dilo-tours", JSON.stringify({ [uid]: ["home", "event", "community", "profile"] }));
    localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "sunita@example.com" } }));
  }, ME);
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request(); calls.push(r);
    const path = new URL(r.url()).pathname;
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    const args = () => (r.postData() ? r.postDataJSON() : {});
    if (path === "/auth/v1/logout") return route.fulfill({ status: 204, body: "" });
    if (r.headers()["authorization"] !== "Bearer test-access") return json({ message: "JWT expired" }, 401);
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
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

  test("signing out returns to the demo", async ({ page }) => {
    await realAccount(page);
    await page.goto("/profile/");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/signin\/$/);
    await expect(page.getByRole("button", { name: /^Priya Sharma/ })).toBeVisible();
    await expect(page.getByTestId("demo-banner")).toBeVisible();
  });
});
