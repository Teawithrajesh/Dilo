import { expect, test, type Page } from "@playwright/test";

// Invitation Studio, Phase 1 (demo): templates, builder with live preview, drafts on this phone.

async function newWedding(page: Page) {
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page).toHaveURL(/\/studio\/edit\/\?id=inv-/);
  await expect(page.getByTestId("builder-form")).toBeVisible();
}

const preview = (page: Page) => page.getByTestId("builder-preview");

async function showPreview(page: Page) {
  const tab = page.getByRole("tab", { name: /Live preview/ });
  if (await tab.isVisible()) await tab.click();
}
async function showEdit(page: Page) {
  const tab = page.getByRole("tab", { name: /Edit/ });
  if (await tab.isVisible()) await tab.click();
}

test("studio home: hero, occasions and designs; banner stays", async ({ page }) => {
  await page.goto("/studio/");
  await expect(page.getByRole("status").first()).toContainText("DEMO DATA");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every Celebration Deserves an Extraordinary Invitation.");
  await expect(page.getByRole("link", { name: "Create Your Invitation" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore Designs" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Anniversary/ })).toBeDisabled();
  await expect(page.getByTestId("studio-design")).toHaveCount(1);
  await expect(page.getByTestId("studio-design")).toContainText("Royal Heritage");
  await page.getByRole("radio", { name: /Birthday/ }).click();
  await expect(page.getByTestId("studio-design")).toContainText("Luxury Black & Gold");
});

test("home links to the studio", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByTestId("studio-card").click();
  await expect(page).toHaveURL(/\/studio\/$/);
});

test("wedding: edit names and five functions; live preview follows; undo; saved after reload", async ({ page }) => {
  await newWedding(page);
  await page.getByLabel("Bride's name · दुल्हन").fill("Meera");
  await page.getByLabel("Groom's name · दूल्हा").fill("Arjun");
  await expect(page.getByTestId("builder-title")).toHaveText("Meera & Arjun's Wedding");

  // start from no functions, add five
  const events = page.getByTestId("builder-event");
  while (await events.count()) await events.first().getByRole("button", { name: /^Remove/ }).click();
  for (const n of ["Haldi", "Mehndi", "Sangeet", "Baraat & Pheras", "Reception"]) await page.getByRole("button", { name: `+ ${n}` }).click();
  await expect(events).toHaveCount(5);
  await page.getByLabel("Function 3 name").fill("Sangeet Night");
  await page.getByRole("button", { name: "Move Haldi down" }).click(); // Mehndi, Haldi, Sangeet Night, …
  await page.getByTestId("add-event").click();
  await page.getByLabel("Function 6 name").fill("Chooda");
  await page.getByRole("button", { name: "Remove Chooda" }).click();
  await expect(events).toHaveCount(5);
  await page.getByTestId("undo").click(); // brings Chooda back
  await expect(events).toHaveCount(6);
  await page.getByRole("button", { name: "Remove Chooda" }).click();

  await showPreview(page);
  await preview(page).getByTestId("inv-open").click();
  await expect(preview(page).getByTestId("inv-names")).toContainText("Meera");
  await expect(preview(page).getByTestId("inv-names")).toContainText("Arjun");
  await expect(preview(page).getByTestId("inv-event").locator("h3")).toHaveText(["Mehndi", "Haldi", "Sangeet Night", "Baraat & Pheras", "Reception"]);

  await expect(page.getByTestId("builder-saved")).toHaveText("✓ Saved on this phone");
  await page.reload();
  await showEdit(page);
  await expect(page.getByLabel("Bride's name · दुल्हन")).toHaveValue("Meera");
  await expect(page.getByTestId("builder-event")).toHaveCount(5);
});

test("birthday: black & gold design with name and age", async ({ page }) => {
  await page.goto("/studio/");
  await page.getByRole("radio", { name: /Birthday/ }).click();
  await page.getByTestId("use-black-gold").click();
  await page.getByLabel("Name · नाम").fill("Kabir");
  await page.getByLabel("Turning (age) (optional)").fill("7a");
  await expect(page.getByLabel("Turning (age) (optional)")).toHaveValue("7");
  await expect(page.getByTestId("builder-title")).toHaveText("Kabir's Birthday");
  await showPreview(page);
  await expect(preview(page).getByTestId("invitation")).toHaveAttribute("data-template", "black-gold");
  await preview(page).getByTestId("inv-open").click();
  await expect(preview(page).getByTestId("inv-names")).toContainText("Kabirturns 7");
});

test("birthday photo: add it in the builder; it shows on the cover and the invitation; remove it", async ({ page }) => {
  const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", "base64");
  await page.goto("/studio/");
  await page.getByRole("radio", { name: /Birthday/ }).click();
  await page.getByTestId("use-black-gold").click();
  await showPreview(page);
  await expect(preview(page).getByTestId("inv-photo-slot")).toBeAttached(); // shows where the photo goes
  await showEdit(page);
  await page.getByTestId("builder-photo").setInputFiles({ name: "star.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByTestId("builder-photo-thumb").locator("img")).toHaveAttribute("src", /^data:image\/jpeg;base64,/);
  await expect(page.getByTestId("builder-saved")).toHaveText("✓ Saved on this phone");
  await page.getByRole("link", { name: "Preview ▶" }).click();
  await expect(page.getByTestId("inv-open").locator("img")).toHaveAttribute("src", /^data:image\/jpeg/);
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("inv-photo").locator("img")).toBeVisible();
  await expect(page.getByTestId("inv-photo-slot")).toHaveCount(0);
  await page.getByTestId("view-back").click();
  await showEdit(page);
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByTestId("builder-photo-thumb").locator("img")).toHaveCount(0);
});

test("the invitation opens at the top, even after a swipe on the cover (bug of 9 Dec)", async ({ page }) => {
  await page.goto("/studio/view/?template=black-gold");
  await expect(page.getByTestId("inv-open")).toBeVisible();
  // a swipe / wheel on the cover must not move the hidden page
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 4000);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByTestId("inv-open").click();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByTestId("inv-names")).toBeInViewport();
  // after opening the page scrolls normally again
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("full invitation: open, reveal the date by tap, calendar, directions from the typed address", async ({ page }) => {
  await newWedding(page);
  await page.getByLabel("Map link (optional, from Google Maps → Share)").fill("javascript:alert(1)");
  await expect(page.getByRole("alert").filter({ hasText: "doesn't look like a web link" })).toBeVisible();
  await page.getByRole("link", { name: "Preview ▶" }).click();
  await expect(page).toHaveURL(/\/studio\/view\/\?id=/);
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("inv-names")).toBeVisible();
  const reveal = page.getByTestId("inv-reveal");
  await reveal.getByTestId("inv-reveal-tap").click();
  await expect(reveal).toHaveClass(/is-revealed/);
  await expect(page.getByTestId("inv-countdown")).toBeVisible();
  await expect(page.getByRole("link", { name: "📅 Add to calendar" })).toHaveAttribute("href", /^data:text\/calendar/);
  const dir = page.getByRole("link", { name: "📍 Directions" });
  await expect(dir).toHaveAttribute("href", "https://www.google.com/maps/search/?api=1&query=Ummed%20Garden%2C%20Jodhpur%2C%20Circuit%20House%20Road%2C%20Jodhpur%2C%20Rajasthan%20342006");
  await page.getByRole("button", { name: /Attending/ }).click();
  await expect(page.getByText("धन्यवाद! आपका इंतज़ार रहेगा 💛")).toBeVisible();
  await expect(page.getByText("Preview only: RSVP replies are not sent yet.")).toBeVisible();
});

test("pulling the thread reveals the date", async ({ page }) => {
  await page.goto("/studio/view/?template=royal-heritage");
  await page.getByTestId("inv-open").click();
  const thread = page.getByTestId("inv-thread");
  await thread.scrollIntoViewIfNeeded();
  const b = (await thread.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 20);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(b.x + b.width / 2, b.y + 20 + i * 10);
  await page.mouse.up();
  const sec = page.getByTestId("inv-reveal");
  await expect(sec).toHaveClass(/is-revealed/);
  // Bug of 9 Dec: the date section went invisible right after the reveal and came back only after scrolling.
  // Without any scrolling, the section must stay shown (opacity 1).
  await page.waitForTimeout(1500);
  await expect.poll(() => sec.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  await expect(sec).toHaveAttribute("data-in", "");
});

test("reduced motion: everything readable without animation", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce", storageState: "tests/fixtures/tours-seen.json" });
  const page = await ctx.newPage();
  await page.goto("http://localhost:4173/studio/view/?template=black-gold");
  await page.getByTestId("inv-open").click();
  for (const sel of [".inv-sec"]) {
    const ops = await page.locator(sel).evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(ops.every((o) => o === "1")).toBe(true);
  }
  await page.getByTestId("inv-reveal-tap").click();
  await expect(page.getByTestId("inv-countdown")).toBeVisible();
  await ctx.close();
});

test("drafts: listed in the studio, duplicate and delete", async ({ page }) => {
  await newWedding(page);
  await page.getByLabel("Bride's name · दुल्हन").fill("Sara");
  await expect(page.getByTestId("builder-saved")).toHaveText("✓ Saved on this phone");
  await page.goto("/studio/");
  await expect(page.getByTestId("studio-draft")).toHaveCount(1);
  await expect(page.getByTestId("studio-draft")).toContainText("Sara & Kabir's Wedding");
  await page.getByTestId("studio-draft").getByRole("button", { name: "Duplicate" }).click();
  await expect(page.getByTestId("studio-draft")).toHaveCount(2);
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("studio-draft").first().getByRole("button", { name: "Delete" }).click();
  await expect(page.getByTestId("studio-draft")).toHaveCount(1);
});

test("an invitation that isn't on this phone shows a clear message", async ({ page }) => {
  await page.goto("/studio/view/?id=inv-nope");
  await expect(page.getByText("This invitation isn't on this phone")).toBeVisible();
  await page.goto("/studio/edit/?id=inv-nope");
  await expect(page.getByText("This invitation isn't on this phone")).toBeVisible();
});

test("studio screens: no side-scroll, 44 px targets, no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await newWedding(page);
  const id = new URL(page.url()).searchParams.get("id");
  for (const path of ["/studio/", `/studio/edit/?id=${id}`, "/studio/view/?template=royal-heritage"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);
    const small = await page.locator("main a, main button, .inv a, .inv button").evaluateAll((els) =>
      els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44 && !e.closest("p, li span"); }).map((e) => e.textContent?.trim()),
    );
    expect(small, path).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test("music: starts when the guest opens, can be paused, and the organiser can turn it off", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __played: string[] };
    w.__played = [];
    HTMLMediaElement.prototype.play = function () { w.__played.push(this.src); return Promise.resolve(); };
  });
  await page.goto("/studio/view/?template=royal-heritage");
  await expect(page.getByTestId("inv-music")).toHaveCount(0); // silent until the guest taps
  await page.getByTestId("inv-open").click();
  const btn = page.getByTestId("inv-music");
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await expect(btn).toHaveAccessibleName(/Music on.*Wedding Ceremony/);
  expect(await page.evaluate(() => (window as unknown as { __played: string[] }).__played)).toEqual([expect.stringMatching(/\/music\/wedding-ceremony\.mp3$/)]);
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await expect(btn).toContainText("Play music");

  await newWedding(page);
  await page.getByTestId("builder-music").uncheck();
  await page.getByRole("link", { name: "Preview ▶" }).click();
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("inv-names")).toBeVisible();
  await expect(page.getByTestId("inv-music")).toHaveCount(0);
});

test("both music files are served", async ({ request }) => {
  for (const f of ["wedding-ceremony.mp3", "birthday.mp3"]) {
    const r = await request.get(`/music/${f}`);
    expect(r.status(), f).toBe(200);
    expect((await r.body()).length, f).toBeGreaterThan(500_000);
  }
});

test("birthday invitation plays the birthday track", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __played: string[] };
    w.__played = [];
    HTMLMediaElement.prototype.play = function () { w.__played.push(this.src); return Promise.resolve(); };
  });
  await page.goto("/studio/view/?template=black-gold");
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("inv-music")).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => (window as unknown as { __played: string[] }).__played)).toEqual([expect.stringMatching(/\/music\/birthday\.mp3$/)]);
});
