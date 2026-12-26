import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PAGE_HELP } from "../lib/features";

// "यह क्या है?" strip on every inner page (founder, 26 Dec 2026). Text lives in lib/features.ts.

async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
const help = (page: Page) => page.getByTestId("page-help");
const textOf = (id: string) => PAGE_HELP.find((h) => h.id === id)!;

async function expectHelp(page: Page, id: string) {
  await expect(help(page)).toHaveAttribute("data-help", id);
  const h = textOf(id);
  await expect(help(page)).toContainText(h.one);
  for (const s of h.steps) await expect(help(page).getByRole("listitem").filter({ hasText: s })).toHaveCount(1);
  await expect(help(page).getByTestId("page-help-hide")).toHaveText("समझ गया, छुपाएँ");
}

test("every inner page explains itself on the first visit", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  const pages: [string, string][] = [
    ["/communities/", "communities"], ["/communities/new/", "community-new"], ["/community/?id=sharma-family", "community"],
    ["/community/invite/?id=sharma-family", "community-invite"], ["/community/members/?id=sharma-family", "community-members"],
    ["/event/?id=anjali-wedding", "event"], ["/daily/", "daily"], ["/daily/calendar/", "calendar"], ["/daily/horoscope/", "horoscope"],
    ["/notifications/", "notifications"], ["/profile/", "profile"], ["/settings/", "settings"], ["/sparkles/", "sparkles"],
    ["/invitations/", "studio"], ["/studio/", "studio"], ["/invitations/business/", "business"], ["/invitations/business/mine/", "business-mine"],
    ["/dreamlive/", "dreamlive"], ["/dreamlive/edit/", "dreamlive-edit"], ["/dreamlive/achieved/", "dreamlive-achieved"], ["/gifts/", "gifts"],
  ];
  for (const [url, id] of pages) {
    await page.goto(url);
    await expectHelp(page, id);
  }
});

test("the editors explain themselves too", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.goto("/studio/");
  await page.getByTestId("use-royal-heritage").click();
  await expect(page).toHaveURL(/\/studio\/edit\/\?id=inv-/);
  await expectHelp(page, "studio-edit");

  await page.goto("/invitations/business/");
  await page.getByTestId("biz-use-biz-signature-rose").click();
  await expect(page.getByTestId("biz-editor")).toBeVisible();
  await expectHelp(page, "business-edit");
});

test("Home, sign-in and the founder's letter have no strip", async ({ page }) => {
  await page.goto("/signin/");
  await expect(page.getByRole("button", { name: /^Priya Sharma/ })).toBeVisible();
  await expect(help(page)).toHaveCount(0);
  await signInAs(page, "Priya Sharma");
  await expect(page.getByTestId("home-tiles")).toBeVisible();
  await expect(help(page)).toHaveCount(0);
  await expect(page.getByTestId("page-help-open")).toHaveCount(0);
  await page.goto("/letter/");
  await expect(page.locator("main")).toBeVisible();
  await expect(help(page)).toHaveCount(0);
});

test("hide it with one tap, bring it back with ?; each page remembers on its own", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.goto("/communities/");
  await page.getByTestId("page-help-hide").click();
  await expect(help(page)).toHaveCount(0);
  const again = page.getByTestId("page-help-open");
  await expect(again).toHaveText(/यह क्या है\?/);
  await expect(again).toHaveAttribute("aria-expanded", "false");
  await expect(again).toBeFocused(); // keyboard users stay in place

  await page.reload();
  await expect(again).toBeVisible();
  await expect(help(page)).toHaveCount(0);

  // a different page still explains itself
  await page.goto("/daily/");
  await expectHelp(page, "daily");

  await page.goto("/communities/");
  await again.click();
  await expectHelp(page, "communities");
  await expect(page.getByTestId("page-help-hide")).toBeFocused();
  await page.reload();
  await expectHelp(page, "communities");
});

test("still works when the browser blocks storage", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } });
  });
  await page.goto("/gifts/");
  await expectHelp(page, "gifts");
  await page.getByTestId("page-help-hide").click();
  await expect(page.getByTestId("page-help-open")).toBeVisible();
  await page.getByTestId("page-help-open").click();
  await expectHelp(page, "gifts");
});

test("strip: 44 px buttons, no side-scroll, DEMO banner stays, no accessibility problems", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  for (const url of ["/communities/", "/invitations/", "/dreamlive/", "/event/?id=anjali-wedding"]) {
    await page.goto(url);
    await expect(help(page)).toBeVisible();
    await expect(page.getByText("DEMO DATA · Prototype only, nothing is saved")).toBeVisible();
    expect((await page.getByTestId("page-help-hide").boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const open = await new AxeBuilder({ page }).include('[data-testid="page-help"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(open.violations.map((v) => `${url} ${v.id}`)).toEqual([]);
    await page.getByTestId("page-help-hide").click();
    const pill = page.getByTestId("page-help-open");
    expect((await pill.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const closed = await new AxeBuilder({ page }).include('[data-testid="page-help-open"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(closed.violations.map((v) => `${url} ${v.id}`)).toEqual([]);
  }
});

test("every page in the list has one sentence and exactly three short steps", () => {
  const ids = new Set<string>();
  for (const h of PAGE_HELP) {
    expect(ids.has(h.id), h.id).toBe(false);
    ids.add(h.id);
    expect(h.one.length, h.id).toBeLessThan(140);
    expect(h.steps).toHaveLength(3);
    for (const s of h.steps) expect(s.length, `${h.id}: ${s}`).toBeLessThanOrEqual(22);
    for (const p of h.paths) expect(p, h.id).toMatch(/^\/[a-z/-]*\/$/);
  }
  // Sparkles must never sound like money
  const sp = PAGE_HELP.find((h) => h.id === "sparkles")!;
  for (const w of ["redeem", "cash", "rupee", "₹", "coupon", "discount"]) expect(`${sp.one} ${sp.steps.join(" ")}`.toLowerCase()).not.toContain(w);
});
