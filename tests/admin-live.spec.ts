import { expect, test, type Page, type Request } from "@playwright/test";

// The live Admin dashboard (0009). Supabase is FAKED — tests never reach the real project.
// The real permission check is in the database (supabase/tests/40_admin_0009.sql); here we check the screens.
const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const ME = "11111111-1111-1111-1111-111111111111";
test.use({ baseURL: "http://localhost:4174" });

async function live(page: Page, admin: boolean) {
  const calls: Request[] = [];
  await page.addInitScript((uid) => {
    localStorage.setItem("dilo-tours", JSON.stringify({ [uid]: ["home", "event", "community", "profile"] }));
    localStorage.setItem("dilo-auth", JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: uid, email: "sunita@example.com" } }));
  }, ME);
  let pkg = "basic";
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request(); calls.push(r);
    const path = new URL(r.url()).pathname;
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    const rpc = path.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    if (rpc === "is_platform_admin") return json(admin);
    if (rpc?.startsWith("admin_") && !admin) return json({ message: "Not allowed." }, 400);
    if (rpc === "admin_overview") return json([{ accounts: 3, communities: 1, members: 2, celebrations: 0, invitations: 1, invitations_published: 1, rsvps: 4, feedback: 1, early_access: 2, survey: 1, open_reports: 0 }]);
    if (rpc === "admin_storage") return json([
      { bucket: "dreamlive-media", files: 4, bytes: 800 * 1024, db_bytes: 13 * 1024 ** 2, backup_people: 2 },
      { bucket: "photos", files: 3, bytes: 190 * 1024, db_bytes: 13 * 1024 ** 2, backup_people: 2 },
    ]);
    if (rpc === "admin_city_demand") return json([{ city: "jaipur", communities: 1, members: 2, weddings: 0, engagements: 0, birthdays: 0, anniversaries: 0, next_90_days: 0 }]);
    if (rpc === "admin_feedback") return json([{ id: 1, created_at: "2026-12-10T10:00:00Z", rating: 5, kind: "idea", message: "Very nice app", name: "Reena", contact: "reena@example.com", source: "landing" }]);
    if (rpc === "admin_early_access") return json([{ id: 1, created_at: "2026-12-09T10:00:00Z", email: "esha@example.com", name: "Esha", city: "Jaipur" }]);
    if (rpc === "admin_survey") return json([{ id: 1, created_at: "2026-12-08T10:00:00Z", name: "Ravi", city: "jaisalmer", had_group_gift: "yes", occasions: ["wedding"], pain: 4, would_use: "yes", money_way: "upi", comment: "Duplicate gifts every time", wants_gift: true, contact: "9999999999" }]);
    if (rpc === "admin_invitations") return json([{ id: "inv1", created_at: "2026-12-10T09:00:00Z", owner_name: "Sunita Sharma", template_id: "royal-heritage", package_id: pkg, published: true, slug: "tara-dev-abc", replies: 4 }]);
    if (rpc === "admin_set_invitation_package") { pkg = r.postDataJSON().p_package; return route.fulfill({ status: 204, body: "" }); }
    if (rpc) return json([]);
    if (path === "/rest/v1/profiles") return json([{ id: ME, display_name: "Sunita Sharma", bio: null }]);
    if (path === "/rest/v1/profile_private") return json([{ birthday_day: null, birthday_month: null, share_birthday: false, anonymous_default: false }]);
    if (path.startsWith("/rest/v1/")) return json([]);
    return route.fulfill({ status: 404, body: "" });
  });
  return calls;
}

test("a DILO admin sees the live dashboard: totals, invitations (change the package), feedback, early access, survey", async ({ page }) => {
  const calls = await live(page, true);
  await page.goto("/home/");
  await page.getByTestId("admin-card").click();
  await expect(page.getByTestId("live-admin")).toBeVisible();
  await expect(page.getByTestId("admin-overview")).toContainText("Accounts");
  await expect(page.getByTestId("admin-overview")).toContainText("3");
  // Storage use against the free plan (1 GB files, 500 MB database), per bucket.
  await expect(page.getByTestId("admin-storage-files")).toContainText("990 KB of 1 GB");
  await expect(page.getByTestId("admin-storage-db")).toContainText("13.0 MB of 500 MB");
  await expect(page.getByTestId("admin-storage-db")).toContainText("2.6 % used");
  await expect(page.getByTestId("admin-storage")).toContainText("dreamlive-media4 files · 800 KB");
  await expect(page.getByTestId("admin-storage")).toContainText("DreamLive backup users2");
  await expect(page.getByText("Jaipur").first()).toBeVisible();

  await page.getByTestId("admin-tab-invitations").click();
  await expect(page.getByTestId("admin-invitation")).toContainText("Royal Heritage");
  await expect(page.getByTestId("admin-invitation")).toContainText("By Sunita Sharma");
  await page.getByTestId("admin-package").selectOption("premium");
  await expect(page.getByText("Package changed to Premium.")).toBeVisible();
  expect(calls.find((c) => c.url().endsWith("/rpc/admin_set_invitation_package"))!.postDataJSON()).toEqual({ p_id: "inv1", p_package: "premium" });

  await page.getByTestId("admin-tab-feedback").click();
  await expect(page.getByTestId("admin-feedback")).toContainText("Very nice app");
  await page.getByTestId("admin-tab-early").click();
  await expect(page.getByTestId("admin-early")).toContainText("esha@example.com");
  await page.getByTestId("admin-tab-survey").click();
  await expect(page.getByTestId("admin-survey")).toContainText("Jaisalmer");
  await expect(page.getByTestId("admin-survey")).toContainText("Duplicate gifts every time");
  // Every read goes through the server's admin functions, never straight to the tables.
  expect(calls.filter((c) => /\/rest\/v1\/(feedback|early_access|survey_responses)/.test(c.url()))).toHaveLength(0);
});

test("a customer sees no admin card, and /admin/ is closed", async ({ page }) => {
  const calls = await live(page, false);
  await page.goto("/home/");
  await expect(page.getByText(/नमस्ते/)).toBeVisible();
  await expect(page.getByTestId("admin-card")).toHaveCount(0);
  await page.goto("/admin/");
  await expect(page.getByTestId("admin-only")).toBeVisible();
  expect(calls.filter((c) => /\/rpc\/admin_/.test(c.url()))).toHaveLength(0);
});
