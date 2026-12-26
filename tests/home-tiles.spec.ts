import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { HOME_TILES } from "../lib/features";

// Home = four big buttons (founder, 26 Dec 2026). One tap opens the next choices below it.

async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
}
const tile = (page: Page, id: string) => page.getByTestId(`tile-${id}`);
const panel = (page: Page, id: string) => page.getByTestId(`tile-${id}-panel`);

test("four big buttons in order, all closed on the first visit", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await expect(page.getByText("आज क्या करना है? नीचे से एक चुनिए।")).toBeVisible();
  const ids = ["invite", "dream", "diary", "family"];
  for (const [i, id] of ids.entries()) {
    await expect(tile(page, id)).toHaveAttribute("aria-expanded", "false");
    await expect(tile(page, id)).toContainText(`0${i + 1}`);
  }
  await expect(tile(page, "invite")).toContainText("निमंत्रण कार्ड");
  await expect(tile(page, "dream")).toContainText("सपनों का Wallpaper");
  await expect(tile(page, "diary")).toContainText("मेरी डायरी");
  await expect(tile(page, "family")).toContainText("परिवार और जश्न");
  // the old long list is gone from the top level: family content waits inside its tile
  await expect(page.getByTestId("community-link")).toHaveCount(0);
  await expect(page.getByTestId("studio-card")).toHaveCount(0);
});

test("one tap opens the next choices; only one tile is open at a time; tap again closes", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await tile(page, "invite").click();
  await expect(tile(page, "invite")).toHaveAttribute("aria-expanded", "true");
  await expect(panel(page, "invite")).toContainText("किस मौके का card बनाना है?");
  const names = ["शादी", "सगाई", "जन्मदिन", "गृह प्रवेश", "गोद भराई", "Business", "मेरे निमंत्रण"];
  await expect(panel(page, "invite").getByRole("link")).toHaveCount(names.length);
  for (const n of names) await expect(panel(page, "invite").getByRole("link", { name: new RegExp(n) })).toBeVisible();

  await tile(page, "dream").click();
  await expect(panel(page, "invite")).toHaveCount(0);
  await expect(panel(page, "dream").getByRole("link")).toHaveCount(3);
  await tile(page, "dream").click();
  await expect(panel(page, "dream")).toHaveCount(0);
  await expect(tile(page, "dream")).toHaveAttribute("aria-expanded", "false");
});

test("every next button goes to a real page", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  const checks: [string, RegExp, RegExp][] = [
    ["invite", /Business/, /\/invitations\/business\/$/],
    ["invite", /मेरे निमंत्रण/, /\/invitations\/$/],
    ["dream", /नया सपना/, /\/dreamlive\/edit\/$/],
    ["dream", /मेरे सपने/, /\/dreamlive\/$/],
    ["dream", /पूरे हुए सपने/, /\/dreamlive\/achieved\/$/],
  ];
  for (const [id, name, url] of checks) {
    await page.goto("/home/");
    await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
    if ((await tile(page, id).getAttribute("aria-expanded")) !== "true") await tile(page, id).click();
    await panel(page, id).getByRole("link", { name }).click();
    await expect(page).toHaveURL(url);
    await expect(page.locator("h1, h2").first()).toBeVisible();
  }
  // the list in lib/features.ts has no placeholder links
  for (const t of HOME_TILES) for (const o of t.options ?? []) expect(o.href).toMatch(/^\/[a-z]/);
});

test("My Diary opens today's page or the cover", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await tile(page, "diary").click();
  await expect(panel(page, "diary").getByRole("link")).toHaveCount(2);
  await expect(panel(page, "diary").getByRole("link", { name: /आज का पन्ना/ })).toHaveAttribute("href", "/diary/");
  await expect(panel(page, "diary").getByRole("link", { name: /नाम और कवर/ })).toHaveAttribute("href", "/diary/#cover");
});


test("family tile holds groups, coming up and dreams; Home remembers the open tile", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await tile(page, "family").click();
  await expect(panel(page, "family").getByTestId("coming-up")).toBeVisible();
  await expect(panel(page, "family").getByTestId("community-link").first()).toContainText("Sharma Family");
  await expect(panel(page, "family").getByTestId("create-own")).toBeVisible();
  await expect(panel(page, "family").getByTestId("dreams-spotlight")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
  await expect(tile(page, "family")).toHaveAttribute("aria-expanded", "true");
  await tile(page, "family").click(); // closed is remembered too
  await page.reload();
  await expect(page.getByTestId("home-tiles")).toHaveAttribute("data-ready", "");
  await expect(tile(page, "family")).toHaveAttribute("aria-expanded", "false");
});

test("और भी: Sparkles, gift finder, horoscope and feedback; admin has no Sparkles", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await expect(page.getByTestId("sparkles-card")).toBeVisible();
  await page.getByTestId("more-gifts").click();
  await expect(page).toHaveURL(/\/gifts\/$/);
  await page.goto("/home/");
  await page.getByTestId("more-horoscope").click();
  await expect(page).toHaveURL(/\/daily\/horoscope\/$/);
  await page.goto("/home/");
  await page.getByTestId("feedback-card").click();
  await expect(page).toHaveURL(/\/feedback\/$/);

  await page.goto("/profile/");
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: /^DILO Admin/ }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await expect(page.getByTestId("home-tiles")).toBeVisible();
  await expect(page.getByTestId("sparkles-card")).toHaveCount(0);
});

test("tiles: 44 px+ targets, demo banner, no accessibility problems (open and closed)", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await expect(page.getByText("DEMO DATA · Prototype only, nothing is saved")).toBeVisible();
  for (const id of ["invite", "dream", "diary", "family"]) {
    const b = (await tile(page, id).boundingBox())!;
    expect(b.height).toBeGreaterThanOrEqual(44);
  }
  await tile(page, "invite").click();
  for (const l of await panel(page, "invite").getByRole("link").all()) expect((await l.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const r = await new AxeBuilder({ page }).include('[data-testid="home-tiles"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
});
