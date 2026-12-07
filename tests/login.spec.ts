import { expect, test, type Page, type Request } from "@playwright/test";

// Real accounts (Step 2a): email-code login on the live build (site/). Supabase is FAKED — tests never reach the real project.
const SB = "https://ieaczkseiggwyaetjcdd.supabase.co";
const UID = "11111111-1111-1111-1111-111111111111";

// Cloudflare Turnstile is FAKED too: the fake widget passes at once (or never, with { robot: true }).
async function fakeTurnstile(page: Page, robot = false) {
  await page.route("https://challenges.cloudflare.com/**", (route) => route.fulfill({
    contentType: "text/javascript",
    body: `window.turnstile = { render(el, o) { el.textContent = "fake check"; ${robot ? "" : 'setTimeout(() => { el.textContent = "passed"; o.callback("test-captcha"); }, 50);'} return "w1"; }, reset() {}, remove() {} };`,
  }));
}

// Opens the login page and waits until the fake robot check has passed (like a real person would).
async function openLogin(page: Page, path = "/login/") {
  await page.goto(path);
  await expect(page.getByTestId("turnstile")).toHaveText("passed");
}

async function fakeAuth(page: Page, opts: { name?: string; otpStatus?: number; verifyStatus?: number; robot?: boolean } = {}) {
  const calls: Request[] = [];
  await fakeTurnstile(page, opts.robot);
  let name = opts.name ?? "New member";
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request(); calls.push(r);
    const u = new URL(r.url());
    if (u.pathname === "/auth/v1/otp") return route.fulfill({ status: opts.otpStatus ?? 200, contentType: "application/json", body: opts.otpStatus === 429 ? '{"error_code":"over_email_send_rate_limit","msg":"email rate limit exceeded"}' : "{}" });
    if (u.pathname === "/auth/v1/verify") {
      if (opts.verifyStatus) return route.fulfill({ status: opts.verifyStatus, contentType: "application/json", body: '{"error_code":"otp_expired","msg":"Token has expired or is invalid"}' });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_in: 3600, user: { id: UID, email: "sunita@example.com" } }) });
    }
    if (u.pathname === "/auth/v1/logout") return route.fulfill({ status: 204, body: "" });
    if (u.pathname === "/rest/v1/profiles" && r.method() === "GET") return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ display_name: name }]) });
    if (u.pathname === "/rest/v1/profiles" && r.method() === "PATCH") { name = r.postDataJSON().display_name; return route.fulfill({ status: 204, body: "" }); }
    return route.fulfill({ status: 404, body: "" });
  });
  return calls;
}

test.describe("live site", () => {
  test.use({ baseURL: "http://localhost:4174" });

  test("the \"I'm not a robot\" check (Turnstile) must pass before a code is sent", async ({ page }) => {
    const calls = await fakeAuth(page, { robot: true });
    await page.goto("/login/");
    await expect(page.getByTestId("turnstile")).toBeVisible();
    await page.getByLabel("Email").fill("sunita@example.com");
    await page.getByRole("button", { name: /Send code/ }).click();
    await expect(page.getByRole("alert").filter({ hasText: "I'm not a robot" })).toBeVisible();
    expect(calls.some((c) => c.url().endsWith("/auth/v1/otp"))).toBe(false);
  });

  test("a new person signs in with an email code and chooses a name", async ({ page }) => {
    const calls = await fakeAuth(page);
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("  Sunita@Example.com ");
    await page.getByRole("button", { name: /Send code/ }).click();
    await expect(page.getByTestId("login-code")).toContainText("sunita@example.com");
    const otp = calls.find((c) => c.url().endsWith("/auth/v1/otp"))!;
    expect(otp.postDataJSON()).toEqual({ email: "sunita@example.com", create_user: true, gotrue_meta_security: { captcha_token: "test-captcha" } });
    expect(otp.headers()["apikey"]).toMatch(/^sb_publishable_/);
    await expect(page.getByRole("button", { name: "New code in 60s" })).toBeDisabled();

    await page.getByLabel("Code from the email").fill("12 34 56");
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page.getByTestId("login-name")).toBeVisible();
    expect(calls.find((c) => c.url().endsWith("/auth/v1/verify"))!.postDataJSON()).toEqual({ type: "email", email: "sunita@example.com", token: "123456" });

    await page.getByLabel(/Your name/).fill("Sunita Sharma");
    await page.getByRole("button", { name: /Continue/ }).click();
    await expect(page.getByTestId("account")).toContainText("Namaste, Sunita Sharma");
    const patch = calls.find((c) => c.method() === "PATCH")!;
    expect(patch.url()).toBe(`${SB}/rest/v1/profiles?id=eq.${UID}`);
    expect(patch.headers()["authorization"]).toBe("Bearer test-access");
    expect(patch.postDataJSON()).toEqual({ display_name: "Sunita Sharma" });

    // the session survives a reload; signing out clears it
    await page.reload();
    await expect(page.getByTestId("account")).toBeVisible();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByTestId("login-email")).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("dilo-auth"))).toBeNull();
  });

  test("a returning person goes straight to their account", async ({ page }) => {
    await fakeAuth(page, { name: "Ravi" });
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("ravi@example.com");
    await page.getByRole("button", { name: /Send code/ }).click();
    await page.getByLabel("Code from the email").fill("654321");
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page.getByTestId("account")).toContainText("Namaste, Ravi");
  });

  test("after login, an invite link brings the person back to the invite (only paths on this site)", async ({ page }) => {
    await fakeAuth(page, { name: "Ravi" });
    await openLogin(page, `/login/?next=${encodeURIComponent("/join/?code=0a1b2c3d4e5f60718293a4b5")}`);
    await page.getByLabel("Email").fill("ravi@example.com");
    await page.getByRole("button", { name: /Send code/ }).click();
    await page.getByLabel("Code from the email").fill("654321");
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page).toHaveURL(/\/join\/\?code=0a1b2c3d4e5f60718293a4b5$/);
    // another website is never followed
    await page.goto(`/login/?next=${encodeURIComponent("//evil.example.com/")}`);
    await expect(page).toHaveURL(/\/account\/$/);
  });

  test("friendly errors: bad email, wrong code, too many tries", async ({ page }) => {
    await fakeAuth(page, { verifyStatus: 403 });
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: /Send code/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("valid email");
    await page.getByLabel("Email").fill("a@example.com");
    await page.getByRole("button", { name: /Send code/ }).click();
    await page.getByLabel("Code from the email").fill("abc");
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("only numbers");
    await page.getByLabel("Code from the email").fill("111111");
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("wrong or has expired");
    expect(await page.evaluate(() => localStorage.getItem("dilo-auth"))).toBeNull();
  });

  test("rate limit is explained", async ({ page }) => {
    await fakeAuth(page, { otpStatus: 429 });
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("a@example.com");
    await page.getByRole("button", { name: /Send code/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("Too many tries");
  });

  test("the account page needs a sign-in", async ({ page }) => {
    await fakeAuth(page);
    await page.goto("/account/");
    await expect(page.getByTestId("login-email")).toBeVisible();
  });
});

test("on the phone copy (no Supabase) login explains real accounts are on dilowish.com", async ({ page }) => {
  await page.goto("/login/");
  await expect(page.getByTestId("login-offline")).toContainText("dilowish.com");
  await page.goto("/signin/");
  await expect(page.getByTestId("real-login-cta")).toBeVisible();
});
