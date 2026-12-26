import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });

/** WCAG contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string) {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test("a new member gets the founder's welcome letter and can read it in English or Hindi", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Neha Verma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await tab(page, "Alerts").click();
  const notice = page.getByTestId("notice").filter({ hasText: "welcome letter" });
  await expect(notice).toHaveCount(1);
  await expect(notice).toContainText("Rajesh Kumar, founder of DILO Wish");
  await notice.getByRole("link").click();
  await expect(page).toHaveURL(/\/letter\/$/);
  const letter = page.getByTestId("letter");
  await expect(page.getByTestId("letter-subject")).toHaveText("Welcome to DILO Wish, Neha");
  await expect(letter).toContainText("Dear Neha,");
  await expect(letter).toContainText("We're truly excited to have you here.");
  // the logo, at the top (founder, 26 Dec 2026)
  await expect(page.getByTestId("letter-logo")).toBeVisible();
  expect(await page.getByTestId("letter-logo").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  // what the name means: DIL + O + Wish
  const meaning = page.getByTestId("letter-meaning");
  await expect(meaning).toContainText("What our name means");
  await expect(meaning.locator("dt")).toHaveCount(3);
  await expect(meaning).toContainText("your heart, your love.");
  await expect(meaning).toContainText("your circle: family, friends and the people who are yours.");
  await expect(meaning).toContainText("the dreams and good wishes you hold for them.");
  await expect(meaning.getByRole("img", { name: "O" })).toBeVisible();
  // a short summary of what DILO Wish does today, then the promise
  const sections = page.getByTestId("letter-section");
  await expect(sections).toHaveCount(2);
  await expect(sections.nth(0).getByRole("heading")).toHaveText("What you can do on DILO Wish");
  for (const t of ["Family & wishes:", "Invitation cards:", "DreamLive:", "My Diary:"]) await expect(sections.nth(0)).toContainText(t);
  await expect(sections.nth(1).getByRole("heading")).toHaveText("Our promise");
  await expect(sections.nth(1)).toContainText("DILO Wish never touches your money");
  await expect(letter).toContainText("We're committed to giving you the best experience.");
  await expect(letter).toContainText("Profile → Send feedback");
  // no signature: the printed name is enough (founder, 26 Dec 2026)
  await expect(page.getByTestId("letter-sign")).toHaveCount(0);
  await expect(page.getByTestId("letter-name")).toHaveText("Rajesh Kumar");
  await expect(page.getByTestId("letter-name")).toHaveCSS("font-family", /Cormorant/);
  await expect(letter).toContainText("Founder, DILO Wish · dilowish.com");
  // cream paper and Cormorant, the founder's chosen look (26 Dec 2026); ink and gold-brown labels are readable on it,
  // and the white "DIL" of the logo sits on a navy seal
  await expect(letter).toHaveCSS("background-color", "rgb(248, 241, 230)");
  await expect(page.getByTestId("letter-subject")).toHaveCSS("font-family", /Cormorant/);
  for (const fg of ["#2b2118", "#6f5428", "#5c4630"]) expect(contrast(fg, "#f8f1e6")).toBeGreaterThanOrEqual(4.5);
  await expect(page.getByTestId("letter-logo").locator("..")).toHaveCSS("background-image", /radial-gradient/);
  // short: the whole letter fits one page
  const words = (await letter.innerText()).split(/\s+/).filter(Boolean).length;
  expect(words).toBeLessThanOrEqual(200);

  await page.getByRole("tab", { name: "हिंदी" }).click();
  await expect(letter).toHaveAttribute("lang", "hi");
  await expect(letter).toContainText("नमस्ते Neha जी,");
  await expect(letter).toContainText("आपको यहाँ पाकर हम सच में बहुत excited हैं।");
  await expect(meaning).toContainText("हमारे नाम का मतलब");
  await expect(meaning).toContainText("आपका अपना circle: परिवार, दोस्त और अपने लोग।");
  await expect(page.getByTestId("letter-section").nth(0).getByRole("heading")).toHaveText("DILO Wish पर आप क्या कर सकते हैं");
  await expect(page.getByTestId("letter-section").nth(1)).toContainText("DILO Wish आपके पैसों को कभी नहीं छूता");
  await expect(letter).toContainText("हम आपको सबसे अच्छा अनुभव देने के लिए पूरी तरह committed हैं।");
  await expect(page.getByTestId("letter-name")).toHaveText("राजेश कुमार");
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
    expect(html).toContain(lang === "en" ? "DILO Wish never touches your money" : "DILO Wish आपके पैसों को कभी नहीं छूता");
    expect(html).toContain('src="https://dilowish.com/brand/dilo-logo.png"');
    expect(html).toContain(lang === "en" ? "What our name means" : "हमारे नाम का मतलब");
    expect(txt).toContain(lang === "en" ? "Rajesh Kumar" : "राजेश कुमार");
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
