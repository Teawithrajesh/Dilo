import { expect, test, type Page, type Request } from "@playwright/test";

// Site visitors (0021). Supabase is FAKED: tests never reach the real project. The counting rules and the admin check
// are tested on a real Postgres in supabase/tests/90_visitors_0021.sql; here: what the website sends and shows.
const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const ME = "11111111-1111-1111-1111-111111111111";
test.use({ baseURL: "http://localhost:4174" });

/** Playwright's browser says it is automated (navigator.webdriver), which the counter skips like a robot. */
const asPerson = (page: Page) => page.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));

const signedIn = (page: Page) => page.addInitScript((uid) => {
  localStorage.setItem("dilo-tours", JSON.stringify({ [uid]: ["home", "event", "community", "profile"] }));
  if (!sessionStorage.getItem("signed-out")) {
    localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "sunita@example.com" } }));
  }
}, ME);

async function fake(page: Page, opts: { admin?: boolean; visitors?: unknown } = {}) {
  const calls: Request[] = [];
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request(); calls.push(r);
    const path = new URL(r.url()).pathname;
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    if (rpc === "record_visit") return route.fulfill({ status: 204, body: "" });
    if (rpc === "is_platform_admin") return json(!!opts.admin);
    if (rpc === "admin_visitors") return opts.visitors === undefined ? json({ message: "Could not find the function" }, 404) : json(opts.visitors);
    if (rpc === "admin_overview") return json([{ accounts: 5, communities: 1, members: 2, celebrations: 0, invitations: 1, invitations_published: 1, rsvps: 0, feedback: 0, early_access: 0, survey: 0, open_reports: 0 }]);
    if (rpc === "admin_storage") return json([{ bucket: "photos", files: 3, bytes: 198 * 1024, db_bytes: 13 * 1024 ** 2, backup_people: 0 }]);
    if (rpc) return json([]);
    if (path === "/rest/v1/profiles") return json([{ id: ME, display_name: "Sunita Sharma", bio: null }]);
    if (path === "/rest/v1/profile_private") return json([{ birthday_day: null, birthday_month: null, share_birthday: false, anonymous_default: false }]);
    if (path.startsWith("/rest/v1/")) return json([]);
    return route.fulfill({ status: 404, body: "" });
  });
  const visits = () => calls.filter((c) => c.url().endsWith("/rpc/record_visit"));
  return { calls, visits };
}

const indiaDay = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() + offset * 86_400_000));

test("a visitor is counted once a day; each page opened is a page view; nothing about who is sent", async ({ page }) => {
  await asPerson(page);
  const { visits } = await fake(page);
  await page.goto("/");
  await expect.poll(() => visits().length).toBe(1);
  expect(visits()[0].postDataJSON()).toEqual({ p_gap: 31 }); // first visit ever
  expect(visits()[0].headers()["authorization"]).toBeUndefined(); // signed out: no account, no id
  expect(await page.evaluate(() => localStorage.getItem("dilo-visit-last"))).toBe(indiaDay());

  await page.goto("/invitations/business/");
  await expect.poll(() => visits().length).toBe(2);
  expect(visits()[1].postDataJSON()).toEqual({ p_gap: null }); // same visitor, same day: a page view only

  // Moving between pages inside the site (no page reload) counts too.
  await page.goto("/invitations/business/");
  await expect.poll(() => visits().length).toBe(3);
  await page.getByRole("link", { name: "All invitations" }).click();
  await expect(page).toHaveURL(/\/invitations\/$/);
  await expect.poll(() => visits().length).toBe(4);
  expect(visits().every((v, i) => i === 0 || v.postDataJSON().p_gap === null)).toBe(true);

  // Back 3 days later: a visitor again today, and the server learns only "3 days since the last visit".
  await page.evaluate((d) => localStorage.setItem("dilo-visit-last", d), indiaDay(-3));
  await page.goto("/");
  await expect.poll(() => visits().length).toBe(5);
  expect(visits()[4].postDataJSON()).toEqual({ p_gap: 3 });
  // Back after months (or a broken date): "long ago".
  await page.evaluate(() => localStorage.setItem("dilo-visit-last", "2025-01-01"));
  await page.goto("/");
  await expect.poll(() => visits().length).toBe(6);
  expect(visits()[5].postDataJSON()).toEqual({ p_gap: 31 });
});

test("robots and automated browsers are not counted", async ({ page }) => {
  const { visits } = await fake(page); // Playwright's own browser: navigator.webdriver = true
  await page.goto("/");
  await page.goto("/invitations/business/");
  await page.waitForTimeout(800);
  expect(visits()).toHaveLength(0);
});

test("a signed-in person is counted with their sign-in, so the server can leave DILO admins out", async ({ page }) => {
  await asPerson(page);
  await signedIn(page);
  const { visits } = await fake(page);
  await page.goto("/home/");
  await expect.poll(() => visits().length).toBe(1);
  expect(visits()[0].headers()["authorization"]).toBe("Bearer test-access");
  expect(visits()[0].postDataJSON()).toEqual({ p_gap: 31 });
});

test("the admin sees visitors today, in 7 days and in 30 days; their own phone stops counting, even signed out", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await asPerson(page);
  await signedIn(page);
  const { visits } = await fake(page, { admin: true, visitors: [{ today_visitors: 12, today_views: 30, week_visitors: 85, week_views: 240, month_visitors: 1234, month_views: 5210, since: "2026-12-25" }] });
  await page.goto("/admin/");
  const box = page.getByTestId("admin-visitors");
  await expect(page.getByTestId("admin-visitors-today")).toContainText("Todayआज");
  await expect(page.getByTestId("admin-visitors-today")).toContainText("12");
  await expect(page.getByTestId("admin-visitors-today")).toContainText("30 pages opened");
  await expect(page.getByTestId("admin-visitors-week")).toContainText("85");
  await expect(page.getByTestId("admin-visitors-week")).toContainText("240 pages opened");
  await expect(page.getByTestId("admin-visitors-month")).toContainText("1,234");
  await expect(page.getByTestId("admin-visitors-month")).toContainText("5,210 pages opened");
  await expect(box).toContainText("counting since 25 Dec 2026");
  await expect(box).toContainText("no names, IP addresses or cookies");
  await expect(page.getByTestId("admin-overview")).toContainText("Accounts"); // the rest of the dashboard is there
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect(await page.evaluate(() => localStorage.getItem("dilo-visit-off"))).toBe("1");

  // From now on this phone is never counted: not on other pages, not after signing out.
  const before = visits().length;
  await page.goto("/home/");
  await page.evaluate(() => { sessionStorage.setItem("signed-out", "1"); localStorage.removeItem("dilo-auth"); });
  await page.goto("/");
  await page.goto("/invitations/business/");
  await page.waitForTimeout(800);
  expect(visits()).toHaveLength(before);
});

test("before the database step is applied, the admin page says so and everything else still works", async ({ page }) => {
  await signedIn(page);
  await fake(page, { admin: true });
  await page.goto("/admin/");
  await expect(page.getByTestId("live-admin")).toBeVisible();
  await expect(page.getByText("Visitor counts are not set up yet")).toBeVisible();
  await expect(page.getByTestId("admin-overview")).toContainText("Accounts");
  await expect(page.getByTestId("live-admin").getByRole("alert")).toHaveCount(0); // no red error banner for this
});

test("the phone build counts nothing (no Supabase at all)", async ({ page }) => {
  await asPerson(page);
  const supabase: string[] = [];
  page.on("request", (r) => { if (r.url().startsWith(SB)) supabase.push(r.url()); });
  await page.goto("http://localhost:4173/");
  await page.goto("http://localhost:4173/invitations/business/");
  await page.waitForTimeout(800);
  expect(supabase).toHaveLength(0);
  expect(await page.evaluate(() => localStorage.getItem("dilo-visit-last"))).toBeNull();
});
