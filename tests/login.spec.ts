import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type Request } from "@playwright/test";

// Real accounts: email + password login on the live build (site/); the email is verified once (10 Dec 2026). Supabase is FAKED — tests never reach the real project.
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

type Opts = { name?: string; robot?: boolean; wrongPassword?: boolean; notConfirmed?: boolean; signupStatus?: number; verifyFails?: boolean; weak?: boolean };
async function fakeAuth(page: Page, opts: Opts = {}) {
  const calls: Request[] = [];
  await fakeTurnstile(page, opts.robot);
  let name = opts.name ?? "New member";
  let password = "Mehendi@2026";
  const session = JSON.stringify({ access_token: "test-access", refresh_token: "test-refresh", expires_in: 3600, user: { id: UID, email: "sunita@example.com" } });
  const json = (status: number, body: unknown) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
  await page.route(`${SB}/**`, async (route) => {
    const r = route.request(); calls.push(r);
    const u = new URL(r.url());
    const body = r.postData() ? r.postDataJSON() : {};
    if (u.pathname === "/auth/v1/signup") {
      if (opts.signupStatus === 429) return route.fulfill(json(429, { error_code: "over_email_send_rate_limit", msg: "email rate limit exceeded" }));
      if (opts.weak) return route.fulfill(json(422, { error_code: "weak_password", msg: "Password should be at least 8 characters." }));
      name = body.data?.display_name ?? name; password = body.password;
      return route.fulfill(json(200, { id: UID, email: body.email })); // email checks on: no session yet
    }
    if (u.pathname === "/auth/v1/token" && u.searchParams.get("grant_type") === "password") {
      if (opts.notConfirmed) return route.fulfill(json(400, { error_code: "email_not_confirmed", msg: "Email not confirmed" }));
      if (opts.wrongPassword || body.password !== password) return route.fulfill(json(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" }));
      return route.fulfill({ status: 200, contentType: "application/json", body: session });
    }
    if (u.pathname === "/auth/v1/resend" || u.pathname === "/auth/v1/recover") return route.fulfill(json(200, {}));
    if (u.pathname === "/auth/v1/verify") {
      if (opts.verifyFails) return route.fulfill(json(403, { error_code: "otp_expired", msg: "Token has expired or is invalid" }));
      return route.fulfill({ status: 200, contentType: "application/json", body: session });
    }
    if (u.pathname === "/auth/v1/user" && r.method() === "GET") return route.fulfill(json(200, { id: UID, email: "sunita@example.com" }));
    if (u.pathname === "/auth/v1/user" && r.method() === "PUT") {
      if (r.headers()["authorization"] !== "Bearer test-access") return route.fulfill(json(401, { msg: "JWT expired" }));
      if (body.password === password) return route.fulfill(json(422, { error_code: "same_password", msg: "New password should be different from the old password." }));
      password = body.password; return route.fulfill(json(200, { id: UID }));
    }
    if (u.pathname === "/auth/v1/logout") return route.fulfill({ status: 204, body: "" });
    if (u.pathname === "/rest/v1/profiles" && r.method() === "GET") return route.fulfill(json(200, [{ display_name: name }]));
    if (u.pathname === "/rest/v1/profiles" && r.method() === "PATCH") { name = r.postDataJSON().display_name; return route.fulfill({ status: 204, body: "" }); }
    return route.fulfill({ status: 404, body: "" });
  });
  return calls;
}
const authCall = (calls: Request[], path: string) => calls.filter((c) => new URL(c.url()).pathname === `/auth/v1/${path}`);

test.describe("live site", () => {
  test.use({ baseURL: "http://localhost:4174" });

  test("the \"I'm not a robot\" check (Turnstile) must pass before signing in", async ({ page }) => {
    const calls = await fakeAuth(page, { robot: true });
    await page.goto("/login/");
    await expect(page.getByTestId("turnstile")).toBeVisible();
    await page.getByLabel("Email").fill("sunita@example.com");
    await page.getByTestId("login-password").fill("Mehendi@2026");
    await page.getByRole("button", { name: /^Sign in ·/ }).click();
    await expect(page.getByRole("alert").filter({ hasText: "I'm not a robot" })).toBeVisible();
    expect(authCall(calls, "token")).toHaveLength(0);
  });

  test("create an account: name + email + password; the email is verified once by its link; then straight in", async ({ page }) => {
    const calls = await fakeAuth(page);
    await openLogin(page, "/login/");
    await page.getByTestId("login-tab-signup").click();
    await page.getByLabel(/Your name/).fill("Sunita Sharma");
    await page.getByLabel("Email").fill("  Sunita@Example.com ");
    await page.getByTestId("signup-password").fill("short");
    await page.getByTestId("signup-password2").fill("short");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("at least 8 characters");
    await page.getByTestId("signup-password").fill("12345678");
    await page.getByTestId("signup-password2").fill("12345678");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("a letter, a number and a special character");
    await page.getByTestId("signup-password").fill("Mehendi2026");
    await page.getByTestId("signup-password2").fill("Mehendi2026");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("special character"); // letters + numbers alone are not enough
    await page.getByTestId("signup-password").fill("Sunita@2026");
    await page.getByTestId("signup-password2").fill("Sunita@2026");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("don't use your email");
    await page.getByTestId("signup-password").fill("Mehendi@2026");
    await page.getByTestId("signup-password2").fill("Mehendi@2025");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("not the same");
    await page.getByTestId("signup-password2").fill("Mehendi@2026");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await expect(page.getByTestId("login-verify")).toContainText("sunita@example.com");
    const su = authCall(calls, "signup")[0];
    expect(su.postDataJSON()).toEqual({ email: "sunita@example.com", password: "Mehendi@2026", data: { display_name: "Sunita Sharma" }, gotrue_meta_security: { captcha_token: "test-captcha" } });
    expect(new URL(su.url()).searchParams.get("redirect_to")).toBe("http://localhost:4174/auth/confirm/");
    expect(su.headers()["apikey"]).toMatch(/^sb_publishable_/);
    expect(await page.evaluate(() => localStorage.getItem("dilo-auth"))).toBeNull(); // not signed in until verified
    await expect(page.getByTestId("login-resend")).toBeDisabled();

    // The link in the email (DILO's template style): checked only after tapping Continue.
    await page.goto("/auth/confirm/?token_hash=pkce_abcdef1234567890&type=email");
    expect(authCall(calls, "verify")).toHaveLength(0);
    await page.getByTestId("confirm-continue").click();
    await expect(page).toHaveURL(/\/onboarding\/$/); // new account: the short welcome tour first
    expect(authCall(calls, "verify")[0].postDataJSON()).toEqual({ type: "email", token_hash: "pkce_abcdef1234567890" });

    // Next time: email + password only, no email to wait for.
    await page.goto("/account/");
    await expect(page.getByTestId("account")).toContainText("Namaste, Sunita Sharma");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByTestId("login-email")).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("dilo-auth"))).toBeNull();
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("sunita@example.com");
    await page.getByTestId("login-password").fill("Mehendi@2026");
    await page.getByRole("button", { name: /^Sign in ·/ }).click();
    await expect(page).toHaveURL(/\/home\/$/); // returning: straight to Home
    expect(authCall(calls, "token")[0].postDataJSON()).toEqual({ email: "sunita@example.com", password: "Mehendi@2026", gotrue_meta_security: { captcha_token: "test-captcha" } });
    expect(calls.filter((c) => /\/auth\/v1\/(otp|resend|recover)/.test(c.url()))).toHaveLength(0); // no email on a normal sign-in
    await page.goto("/account/");
    await expect(page.getByTestId("account")).toBeVisible(); // still signed in
  });

  test("Supabase's default link style (#access_token=…) also verifies the email", async ({ page }) => {
    await fakeAuth(page, { name: "Ravi" });
    await page.goto("/auth/confirm/#access_token=test-access&refresh_token=test-refresh&expires_in=3600&type=signup");
    await expect(page).toHaveURL(/\/onboarding\/$/);
    expect(await page.evaluate(() => location.hash)).toBe("");
  });

  test("a reset link that lands on the home page still opens 'Choose a new password'", async ({ page }) => {
    await fakeAuth(page, { name: "Sunita Sharma" });
    await page.goto("/#access_token=test-access&refresh_token=test-refresh&expires_in=3600&type=recovery");
    await expect(page.getByTestId("login-new-password")).toBeVisible();
    expect(await page.evaluate(() => location.hash)).toBe("");
  });

  test("a new account: welcome tour, then the founder's welcome letter once, then Home", async ({ page }) => {
    await fakeAuth(page, { name: "Sunita Sharma" });
    await page.goto("/auth/confirm/#access_token=test-access&refresh_token=test-refresh&expires_in=3600&type=signup");
    await expect(page).toHaveURL(/\/onboarding\/$/);
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page).toHaveURL(/\/letter\/\?welcome=1$/);
    await expect(page.getByTestId("letter")).toContainText("Welcome to the DILO Wish family.");
    await page.getByTestId("letter-continue").click();
    await expect(page).toHaveURL(/\/home\/$/);
  });

  test("a code typed from the verification email works too", async ({ page }) => {
    const calls = await fakeAuth(page);
    await openLogin(page, "/login/?mode=signup");
    await page.getByLabel(/Your name/).fill("Ravi Kumar");
    await page.getByLabel("Email").fill("ravi@example.com");
    await page.getByTestId("signup-password").fill("Rangoli#4ever");
    await page.getByTestId("signup-password2").fill("Rangoli#4ever");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await page.getByLabel(/type the code/).fill("12 34 56");
    await page.getByRole("button", { name: /Continue/ }).click();
    await expect(page).toHaveURL(/\/onboarding\/$/);
    expect(authCall(calls, "verify")[0].postDataJSON()).toEqual({ type: "email", email: "ravi@example.com", token: "123456" });
  });

  test("forgot password: a reset link by email, then a new password, then signed in", async ({ page }) => {
    const calls = await fakeAuth(page, { name: "Sunita Sharma" });
    await openLogin(page, "/login/");
    await page.getByTestId("login-forgot").click();
    await page.getByLabel("Email").fill("sunita@example.com");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByTestId("login-reset-sent")).toContainText("choose a new password");
    const rec = authCall(calls, "recover")[0];
    expect(rec.postDataJSON()).toEqual({ email: "sunita@example.com", gotrue_meta_security: { captcha_token: "test-captcha" } });
    expect(new URL(rec.url()).searchParams.get("redirect_to")).toBe("http://localhost:4174/auth/confirm/");

    await page.goto("/auth/confirm/?token_hash=pkce_reset1234567890&type=recovery");
    await page.getByTestId("confirm-continue").click();
    await expect(page.getByTestId("login-new-password")).toBeVisible();
    await page.getByTestId("new-password").fill("Mehendi@2026");
    await page.getByTestId("new-password2").fill("Mehendi@2026");
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page.locator("p[role=alert]")).toContainText("different from the old one");
    await page.getByTestId("new-password").fill("NayaPass!99");
    await page.getByTestId("new-password2").fill("NayaPass!99");
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page).toHaveURL(/\/home\/$/);
    const put = calls.filter((c) => c.method() === "PUT" && c.url().endsWith("/auth/v1/user")).at(-1)!;
    expect(put.postDataJSON()).toEqual({ password: "NayaPass!99" });
    expect(put.headers()["authorization"]).toBe("Bearer test-access");
  });

  test("an older account without a name chooses one after signing in", async ({ page }) => {
    const calls = await fakeAuth(page);
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("sunita@example.com");
    await page.getByTestId("login-password").fill("Mehendi@2026");
    await page.getByRole("button", { name: /^Sign in ·/ }).click();
    await page.getByLabel(/Your name/).fill("Sunita Sharma");
    await page.getByRole("button", { name: /Continue/ }).click();
    await expect(page).toHaveURL(/\/home\/$/);
    const patch = calls.find((c) => c.method() === "PATCH")!;
    expect(patch.url()).toBe(`${SB}/rest/v1/profiles?id=eq.${UID}`);
    expect(patch.postDataJSON()).toEqual({ display_name: "Sunita Sharma" });
  });

  test("after login, an invite link brings the person back to the invite (only paths on this site)", async ({ page }) => {
    await fakeAuth(page, { name: "Ravi" });
    await openLogin(page, `/login/?next=${encodeURIComponent("/join/?code=0a1b2c3d4e5f60718293a4b5")}`);
    await page.getByLabel("Email").fill("ravi@example.com");
    await page.getByTestId("login-password").fill("Mehendi@2026");
    await page.getByRole("button", { name: /^Sign in ·/ }).click();
    await expect(page).toHaveURL(/\/join\/\?code=0a1b2c3d4e5f60718293a4b5$/);
    // another website is never followed
    await page.goto(`/login/?next=${encodeURIComponent("//evil.example.com/")}`);
    await expect(page).toHaveURL(/\/home\/$/);
  });

  test("friendly errors: bad email, wrong password, email not verified, expired link, too many tries", async ({ page }) => {
    await fakeAuth(page, { wrongPassword: true });
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: /^Sign in ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("valid email");
    await page.getByLabel("Email").fill("a@example.com");
    await page.getByTestId("login-password").fill("Wrong1234");
    await page.getByRole("button", { name: /^Sign in ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("Email or password is wrong");
    expect(await page.evaluate(() => localStorage.getItem("dilo-auth"))).toBeNull();
  });

  test("not verified yet / expired link / rate limit are explained", async ({ page, context }) => {
    await fakeAuth(page, { notConfirmed: true, verifyFails: true, signupStatus: 429 });
    await openLogin(page, "/login/");
    await page.getByLabel("Email").fill("a@example.com");
    await page.getByTestId("login-password").fill("Mehendi@2026");
    await page.getByRole("button", { name: /^Sign in ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("verify your email first");
    await page.getByTestId("login-tab-signup").click();
    await page.getByLabel(/Your name/).fill("Asha");
    await page.getByLabel("Email").fill("asha@example.com");
    await page.getByTestId("signup-password").fill("Diwali!2026");
    await page.getByTestId("signup-password2").fill("Diwali!2026");
    await page.getByRole("button", { name: /Create account ·/ }).click();
    await expect(page.locator("p[role=alert]")).toContainText("Too many tries");
    await page.goto("/auth/confirm/?token_hash=pkce_old1234567890&type=email");
    await page.getByTestId("confirm-continue").click();
    await expect(page.getByTestId("confirm-error")).toContainText("expired");
    await page.goto("/auth/confirm/#error=access_denied&error_code=otp_expired");
    await expect(page.getByTestId("confirm-error")).toContainText("expired");
    void context;
  });

  test("the password checklist ticks each rule while typing; the welcome page's start card opens on Create account", async ({ page }) => {
    await fakeAuth(page);
    await page.goto("/welcome/");
    await expect(page.getByTestId("start-card").getByTestId("login-signup")).toBeVisible();
    await expect(page.getByTestId("login-tab-signup")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("password-rules").locator("li[data-ok=true]")).toHaveCount(0);
    await page.getByTestId("signup-password").fill("abc1");
    await expect(page.getByTestId("password-rules").locator("li[data-ok=true]")).toHaveCount(2);
    await page.getByTestId("signup-password").fill("abcd1234@");
    await expect(page.getByTestId("password-rules").locator("li[data-ok=true]")).toHaveCount(4);
  });

  test("welcome start card: no robot-check script until you start; create an account and verify, all in the card", async ({ page }) => {
    const calls = await fakeAuth(page, { name: "Sunita Sharma" });
    const cf: string[] = [];
    page.on("request", (r) => { if (r.url().startsWith("https://challenges.cloudflare.com/")) cf.push(r.url()); });
    await page.goto("/welcome/");
    const card = page.getByTestId("start-card");
    await expect(card.getByTestId("login-signup")).toBeVisible();
    await expect(card.getByTestId("turnstile")).toHaveCount(0);
    expect(cf).toEqual([]); // most visitors only read the page: nothing loads from Cloudflare for them

    await card.getByLabel("Your name · आपका नाम").fill("Sunita Sharma");
    await expect(card.getByTestId("turnstile")).toHaveText("passed");
    await card.getByLabel("Email").fill("sunita@example.com");
    await card.getByTestId("signup-password").fill("Mehendi@2026");
    await card.getByTestId("signup-password2").fill("Mehendi@2026");
    await card.getByRole("button", { name: /Create account ·/ }).click();
    await expect(card.getByTestId("login-verify")).toContainText("sunita@example.com");
    await expect(page).toHaveURL(/\/welcome\/$/);
    expect(authCall(calls, "signup")[0].postDataJSON()).toMatchObject({ email: "sunita@example.com", data: { display_name: "Sunita Sharma" } });
    expect(await page.evaluate(() => localStorage.getItem("dilo-auth"))).toBeNull(); // not signed in until verified

    await card.getByLabel("Or type the code from the email").fill("123456");
    await card.getByRole("button", { name: /Continue · आगे बढ़ें/ }).click();
    await expect(page).toHaveURL(/\/onboarding\/$/); // new account: the short welcome tour first
  });

  test("welcome: the header's Sign in opens the Sign in tab; signing in goes to the app; next visit shows Open my DILO", async ({ page }) => {
    await fakeAuth(page, { name: "Sunita Sharma" });
    await page.goto("/welcome/");
    await page.getByTestId("header-signin").click();
    await expect(page).toHaveURL(/#signin$/);
    const card = page.getByTestId("start-card");
    await expect(page.getByTestId("login-tab-signin")).toHaveAttribute("aria-selected", "true");
    await card.getByLabel("Email").fill("sunita@example.com");
    await card.getByTestId("login-password").fill("wrong-one-1!");
    await expect(card.getByTestId("turnstile")).toHaveText("passed");
    await card.getByRole("button", { name: /Sign in · अंदर जाएँ/ }).click();
    await expect(card.locator("p[role=alert]")).toBeVisible(); // a wrong password says so, nothing pretends to work
    await expect(page).toHaveURL(/\/welcome\/#signin$/);
    await card.getByTestId("login-password").fill("Mehendi@2026");
    await expect(card.getByTestId("turnstile")).toHaveText("passed");
    await card.getByRole("button", { name: /Sign in · अंदर जाएँ/ }).click();
    await expect(page).toHaveURL(/\/home\/$/);

    await page.goto("/welcome/");
    await expect(page.getByTestId("start-open")).toHaveAttribute("href", "/home/");
    await expect(page.getByTestId("start-card").locator("input")).toHaveCount(0);
  });

  test("welcome start card: 44 px targets and no accessibility problems", async ({ page }) => {
    await fakeAuth(page);
    await page.goto("/welcome/");
    const card = page.getByTestId("start-card");
    for (const tab of ["signup", "signin"]) {
      await page.getByTestId(`login-tab-${tab}`).click();
      // the tabs fade between colours; check once the fade has finished
      await expect(page.getByTestId(`login-tab-${tab}`)).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(page.getByTestId(`login-tab-${tab === "signup" ? "signin" : "signup"}`)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      const small = await card.locator("a, button").evaluateAll((els) => els.filter((e) => {
        const r = e.getBoundingClientRect(); return r.height > 0 && r.height < 44 && !e.closest("p");
      }).map((e) => e.textContent?.trim()));
      expect(small, tab).toEqual([]);
      const r = await new AxeBuilder({ page }).include('[data-testid="start-card"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(r.violations.map((v) => `${tab} ${v.id}`)).toEqual([]);
    }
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
