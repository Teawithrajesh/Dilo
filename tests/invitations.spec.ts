import { expect, test } from "@playwright/test";

// Founder, 9 Dec 2026 (T15): the one-page Static cards are gone. The product is the interactive invitation,
// reachable directly from the welcome page at /invitations/, with designs for every community.

test("welcome → Invitations opens the designs, no sign-in", async ({ page }) => {
  await page.goto("/welcome/");
  await page.getByTestId("welcome-invitations").click();
  await expect(page).toHaveURL(/\/invitations\/$/);
  await expect(page.getByTestId("studio-hero")).toContainText("Premium interactive invitations");
  await expect(page.getByTestId("studio-design")).toHaveCount(14); // wedding designs
});

test("community filter: each community has its own design", async ({ page }) => {
  await page.goto("/invitations/");
  // Each community sees its own designs plus the ones made for every family (Kamal Bloom, Prem Kahani, Shahi Farmaan, The Wedding Passport, Shaadi Express, Love Story Chat).
  const want: Record<string, string[]> = {
    hindu: ["Royal Heritage", "Haveli Darwaza", "Sheesh Mahal"], muslim: ["Chandni Nikah", "Sitaron ki Raat", "Mughal Bagh"],
    sikh: ["Phulkari Karaj"], christian: ["Ivory Vows"],
  };
  for (const [c, names] of Object.entries(want)) {
    await page.getByTestId(`com-${c}`).click();
    const cards = page.getByTestId("studio-design");
    await expect(cards).toHaveCount(names.length + 6);
    for (const n of [...names, "Kamal Bloom", "Prem Kahani", "Shahi Farmaan", "The Wedding Passport", "Shaadi Express", "Love Story Chat"]) await expect(cards.filter({ hasText: n })).toHaveCount(1);
  }
  for (const [c, l] of [["all", "All Wedding Designs"], ["hindu", "Hindu Wedding Design"], ["sikh", "Sikh Wedding Design"], ["muslim", "Muslim Wedding Design"], ["christian", "Christian Wedding Design"]]) {
    await expect(page.getByTestId(`com-${c}`)).toHaveText(l); // founder, 17 Dec 2026: every filter says "Wedding Design"
  }
  await page.getByRole("radio", { name: /Birthday/ }).click();
  await expect(page.getByTestId("studio-design")).toHaveCount(5);
  await expect(page.getByTestId("com-all")).toHaveCount(0);
});

for (const id of ["chandni-nikah", "phulkari-karaj", "ivory-vows", "confetti-party", "haveli-darwaza", "kamal-bloom", "sitaron-ki-raat", "prem-kahani", "velvet-gift", "sheesh-mahal", "shahi-farmaan", "mughal-bagh", "emerald-jewel", "champagne-toast"]) {
  test(`${id}: opens, shows the date, functions, venue and RSVP`, async ({ page }) => {
    await page.goto(`/studio/view/?template=${id}`);
    const inv = page.getByTestId("invitation");
    await expect(inv).toHaveAttribute("data-template", id);
    await page.getByTestId("inv-open").click();
    await expect(page.getByTestId("inv-names")).toBeVisible();
    await page.getByTestId("inv-reveal-tap").click();
    await expect(page.getByTestId("inv-countdown")).toBeVisible();
    expect(await page.getByTestId("inv-event").count()).toBeGreaterThan(1);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/[؀-ۿ]/); // no Urdu/Arabic script (T3)
  });
}

test("making one: pick the Sikh design and the builder opens with it", async ({ page }) => {
  await page.goto("/invitations/");
  await page.getByTestId("com-sikh").click();
  await page.getByTestId("use-phulkari-karaj").click();
  await expect(page).toHaveURL(/\/studio\/edit\/\?id=inv-/);
  await expect(page.getByTestId("builder-form")).toBeVisible();
});

test("old /templates/ links go to /invitations/; no one-page cards or prices remain", async ({ page }) => {
  await page.goto("/templates/");
  await expect(page).toHaveURL(/\/invitations\/$/);
  await expect(page.getByTestId("price-note")).toContainText("before any payment");
  await expect(page.locator("body")).not.toContainText("₹299");
});

// T13: every function opens as its own page, with its own colour, calendar, directions and RSVP.
test("a function opens its own page: colour, calendar, directions, RSVP, next/previous", async ({ page }) => {
  await page.goto("/studio/view/?template=royal-heritage");
  await page.getByTestId("inv-open").click();
  await page.getByTestId("inv-event").filter({ hasText: "Haldi" }).click();
  const fn = page.getByTestId("inv-fn");
  await expect(fn).toBeVisible();
  await expect(fn).toHaveAttribute("data-theme", "haldi");
  await expect(page.getByTestId("inv-fn-name")).toHaveText("Haldi");
  await expect(fn).toContainText("Shades of yellow");
  const cal = await page.getByTestId("inv-fn-calendar").getAttribute("href");
  expect(decodeURIComponent(cal ?? "")).toContain("DTSTART;TZID=Asia/Kolkata:20270211T100000");
  expect(decodeURIComponent(cal ?? "")).toContain("SUMMARY:Haldi");
  await expect(fn.getByRole("link", { name: /Directions/ })).toHaveAttribute("href", /google\.com\/maps/);
  await page.getByTestId("inv-fn-yes").click();
  await expect(page.getByTestId("inv-fn-yes")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("inv-fn-next").click();
  await expect(page.getByTestId("inv-fn-name")).toHaveText("Mehndi");
  await expect(fn).toHaveAttribute("data-theme", "mehndi");
  await page.keyboard.press("Escape");
  await expect(fn).toHaveCount(0);
  await expect(page.getByTestId("inv-event").filter({ hasText: "Haldi" })).toContainText("Going");
});

test("RSVP: guests and which functions; the function choice carries over", async ({ page }) => {
  await page.goto("/studio/view/?template=chandni-nikah");
  await page.getByTestId("inv-open").click();
  await page.getByTestId("inv-event").filter({ hasText: "Walima" }).click();
  await page.getByTestId("inv-fn-yes").click();
  await page.getByTestId("inv-fn-close").click();
  await expect(page.getByTestId("inv-rsvp-more")).toBeVisible(); // saying yes to a function counts as attending
  await page.getByRole("button", { name: "One more guest" }).click();
  await page.getByRole("button", { name: "One more guest" }).click();
  await expect(page.getByTestId("inv-guests")).toHaveText("3");
  await page.getByTestId("inv-which").first().check({ force: true });
  await expect(page.getByTestId("inv-rsvp-summary")).toHaveText("3 guests · 2 of 4 functions");
});

test("inside the builder, a function page covers the visible preview", async ({ page }) => {
  await page.goto("/invitations/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  const tab = page.getByRole("tab", { name: /Live preview/ });
  if (await tab.isVisible()) await tab.click();
  const prev = page.getByTestId("builder-preview");
  await prev.getByTestId("inv-event").filter({ hasText: "Sangeet" }).click();
  const fn = prev.getByTestId("inv-fn");
  await expect(fn).toBeInViewport();
  await expect(fn).toHaveAttribute("data-theme", "sangeet");
  await fn.getByTestId("inv-fn-close").click();
  await expect(fn).toHaveCount(0);
});

// Five opening experiences that don't look alike: each design opens in its own way.
test("each new design has its own way to open", async ({ page }) => {
  const kinds: Record<string, string> = { "haveli-darwaza": "doors", "kamal-bloom": "lotus", "sitaron-ki-raat": "lanterns", "prem-kahani": "book", "velvet-gift": "giftbox" };
  for (const [id, kind] of Object.entries(kinds)) {
    await page.goto(`/studio/view/?template=${id}`);
    await expect(page.locator(`.inv-cover--${kind}`)).toBeVisible();
    await page.getByTestId("inv-open").click();
    await expect(page.locator(`.inv-cover--${kind}`)).toHaveClass(/is-open/);
    await expect(page.locator(`.inv-cover--${kind}`)).toBeHidden({ timeout: 8000 });
  }
});

// Photos (founder, 9 Dec 2026): a couple photo in the arch and an "Our Story" of up to 6 photos.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", "base64");

test("photos: couple photo in the arch, Our Story photos open big, all kept after reload", async ({ page }) => {
  await page.goto("/invitations/");
  await page.getByTestId("use-kamal-bloom").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await page.getByTestId("builder-cover-photo").setInputFiles({ name: "us.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByTestId("builder-cover-remove")).toBeVisible();
  await expect(page.getByTestId("builder-story-item")).toHaveCount(3); // sample moments to fill
  await page.getByTestId("builder-story-photo").first().setInputFiles({ name: "met.png", mimeType: "image/png", buffer: PNG });
  await page.getByLabel("Photo 1 line").fill("Coffee at Lodhi Garden");
  await page.getByTestId("builder-story-add").click();
  await expect(page.getByTestId("builder-story-item")).toHaveCount(4);
  await page.getByTestId("builder-story-photo").first().setInputFiles({ name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") });
  await expect(page.getByTestId("builder-photo-msg")).toContainText("JPG, PNG or WebP");

  await page.reload();
  await expect(page.getByTestId("builder-cover-remove")).toBeVisible();
  const url = page.url().replace("/studio/edit/", "/studio/view/");
  await page.goto(url);
  await page.getByTestId("inv-open").click();
  const img = page.getByTestId("inv-cover-photo");
  await expect(img).toHaveAttribute("src", /^data:image\/jpeg;base64,/);
  const story = page.getByTestId("inv-story");
  await expect(story).toContainText("Coffee at Lodhi Garden");
  await expect(story.getByTestId("inv-story-item").nth(1)).toBeDisabled(); // no photo yet → frame only
  await story.getByTestId("inv-story-item").first().click();
  await expect(page.getByTestId("inv-photo-view")).toContainText("Coffee at Lodhi Garden");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("inv-photo-view")).toHaveCount(0);
});

test("sample designs show an Our Story with photo frames", async ({ page }) => {
  await page.goto("/studio/view/?template=prem-kahani");
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("inv-story")).toContainText("Where it all began");
  await expect(page.getByTestId("inv-story-item")).toHaveCount(3);
});

// Family (bride's side / groom's side).
test("family: bride's and groom's sides open like an accordion", async ({ page }) => {
  await page.goto("/studio/view/?template=royal-heritage");
  await page.getByTestId("inv-open").click();
  const fam = page.getByTestId("inv-family");
  await expect(fam).toContainText("Riya's family");
  await expect(fam).toContainText("Kabir's family");
  await expect(page.getByTestId("inv-family-a")).toHaveAttribute("aria-expanded", "true");
  await expect(fam.getByText("Brother & sister-in-law")).toBeVisible();
  await page.getByTestId("inv-family-b").click();
  await expect(page.getByTestId("inv-family-b")).toHaveAttribute("aria-expanded", "true");
  await expect(fam.getByText("Sister & brother-in-law")).toBeVisible();
  await expect(fam.getByText("Brother & sister-in-law")).toBeHidden();
});

test("invitations have no Wish Box (founder, 9 Dec 2026)", async ({ page }) => {
  await page.goto("/studio/view/?template=kamal-bloom");
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("inv-names")).toBeVisible();
  await expect(page.getByTestId("inv-wishbox")).toHaveCount(0);
  await expect(page.getByText("इच्छा-पेटी")).toHaveCount(0);
});

test("builder: edit the family; there is no Wish Box step", async ({ page }) => {
  await page.goto("/invitations/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await page.getByTestId("builder-familyB-add").click();
  await page.getByLabel(/Kabir's side · लड़के वाले person 4 name/).fill("Chachu & Chachi");
  await page.getByLabel(/Kabir's side · लड़के वाले person 4 relation/).fill("Uncle & aunt");
  await expect(page.getByTestId("builder-wishes")).toHaveCount(0);
  const view = page.url().replace("/studio/edit/", "/studio/view/");
  await page.goto(view);
  await page.getByTestId("inv-open").click();
  await page.getByTestId("inv-family-b").click();
  await expect(page.getByTestId("inv-family")).toContainText("Chachu & Chachi");
});
