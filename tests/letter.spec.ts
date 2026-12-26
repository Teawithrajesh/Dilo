import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });

test("a new member gets the founder's welcome letter and can read it in English or Hindi", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Neha Verma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await tab(page, "Alerts").click();
  const notice = page.getByTestId("notice").filter({ hasText: "welcome letter" });
  await expect(notice).toHaveCount(1);
  await notice.getByRole("link").click();
  await expect(page).toHaveURL(/\/letter\/$/);
  await expect(page.getByTestId("letter-subject")).toHaveText("Welcome to DILO, Neha");
  await expect(page.getByTestId("letter")).toContainText("Dear Neha,");
  await expect(page.getByTestId("letter")).toContainText("not into gifts that sit in a cupboard");
  await expect(page.getByTestId("letter")).toContainText("DILO never touches your money");
  // founder's name (26 Dec 2026): Rajesh Kumar, signed in a handwriting-style font, then the printed name and title
  await expect(page.getByTestId("letter")).toContainText("I'm Rajesh Kumar, the founder.");
  // a short summary of what DILO does today, then the promises (26 Dec 2026)
  const sections = page.getByTestId("letter-section");
  await expect(sections).toHaveCount(2);
  await expect(sections.nth(0).getByRole("heading")).toHaveText("What you can do on DILO");
  for (const t of ["Family & wishes:", "Invitation cards:", "Business invitations too", "DreamLive:", "My Diary:", "Every day:"]) await expect(sections.nth(0)).toContainText(t);
  await expect(sections.nth(1).getByRole("heading")).toHaveText("Our promises");
  await expect(sections.nth(1)).toContainText("We don't sell your details");
  // short: the whole letter fits one page (founder, 26 Dec 2026)
  const words = (await page.getByTestId("letter").innerText()).split(/\s+/).filter(Boolean).length;
  expect(words).toBeLessThanOrEqual(180);
  // the sign is modest, not a big headline
  const signPx = await page.getByTestId("letter-sign").evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(signPx).toBeLessThanOrEqual(30);
  await expect(page.getByTestId("letter")).not.toContainText("I'm Raj,");
  await expect(page.getByTestId("letter-sign")).toHaveText("Rajesh Kumar");
  await expect(page.getByTestId("letter-sign")).toHaveCSS("font-family", /Great Vibes/);
  await expect(page.getByTestId("letter-name")).toHaveText("Rajesh Kumar");
  await expect(page.getByTestId("letter")).toContainText("Founder, DILO · dilowish.com");
  await page.getByRole("tab", { name: "हिंदी" }).click();
  await expect(page.getByTestId("letter")).toContainText("नमस्ते Neha जी,");
  await expect(page.getByTestId("letter")).toContainText("मैं राजेश कुमार हूँ, DILO का founder।");
  await expect(page.getByTestId("letter-section").nth(0).getByRole("heading")).toHaveText("DILO पर आप क्या कर सकते हैं");
  await expect(page.getByTestId("letter-section").nth(1)).toContainText("DILO आपके पैसों को कभी नहीं छूता");
  await expect(page.getByTestId("letter-name")).toHaveText("राजेश कुमार");
  await expect(page.getByTestId("letter")).toHaveAttribute("lang", "hi");
});

test("the letter is sent once per person, not on every sign-in", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Amit Sharma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await tab(page, "Profile").click();
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: /^Amit Sharma/ }).click();
  await tab(page, "Alerts").click();
  await expect(page.getByTestId("notice").filter({ hasText: "welcome letter" })).toHaveCount(1);
});

test("the welcome email templates match the letter and use the name placeholder", () => {
  for (const lang of ["en", "hi"]) {
    const html = readFileSync(`emails/welcome.${lang}.html`, "utf8");
    const txt = readFileSync(`emails/welcome.${lang}.txt`, "utf8");
    expect(html).toContain("{{first_name}}");
    expect(txt).toContain("{{first_name}}");
    expect(html).toContain(lang === "en" ? "DILO never touches your money" : "DILO आपके पैसों को कभी नहीं छूता");
    expect(html).toContain(lang === "en" ? "I'm Rajesh Kumar" : "मैं राजेश कुमार हूँ");
    expect(txt).not.toMatch(/\bRaj\b|राज\s/);
  }
});

test("letter page: no side-scroll, 44 px targets", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.goto("/letter/");
  await expect(page.getByTestId("letter")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const small = await page.locator("main a, main button, nav a").evaluateAll((els) =>
    els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).map((e) => e.textContent?.trim()),
  );
  expect(small).toEqual([]);
});
