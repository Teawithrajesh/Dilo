import { expect, test, type Page } from "@playwright/test";

// The research survey on the phone preview: answers stay on this phone (no database here).

async function choose(page: Page, ...names: string[]) {
  for (const n of names) await page.getByText(n, { exact: true }).click();
  await page.getByRole("button", { name: "आगे · Next →" }).click();
}

test("survey intro: no demo banner, the gift and gifts left", async ({ page }) => {
  await page.goto("/survey/");
  await expect(page.getByTestId("survey-intro")).toBeVisible();
  await expect(page.getByText("DEMO DATA")).toHaveCount(0);
  await expect(page.getByTestId("survey-gift")).toContainText("पहले 100 लोगों को 1,000 Sparkles");
  await expect(page.getByTestId("gifts-left")).toHaveText("🎁 बचे gift: 100 / 100");
  // other pages still have the banner
  await page.goto("/welcome/");
  await expect(page.getByRole("status").first()).toContainText("DEMO DATA");
});

test("the full survey, one question per screen, with the gift", async ({ page }) => {
  await page.goto("/survey/");
  await page.getByRole("button", { name: "शुरू करें · Start →" }).click();
  await expect(page.getByTestId("survey-step")).toHaveText("सवाल 1 / 11");
  const next = page.getByRole("button", { name: "आगे · Next →" });
  await expect(next).toBeDisabled(); // an answer is needed
  await choose(page, "हाँ, 1–2 बार");
  await expect(page.getByText("☑ एक से ज़्यादा चुन सकते हैं · choose all that apply")).toBeVisible();
  await page.getByText("दूसरा", { exact: true }).click();
  await page.getByLabel("दूसरा मौका · Other occasion (optional)").fill("Griha pravesh");
  await choose(page, "जन्मदिन", "शादी");
  await choose(page, "मैंने खुद");
  await choose(page, "WhatsApp group");
  // "no problem" can't be ticked together with a real problem
  await page.getByText("कोई परेशानी नहीं हुई", { exact: true }).click();
  await page.getByText("पैसे इकट्ठा करना मुश्किल था", { exact: true }).click();
  await expect(page.getByRole("checkbox", { name: /कोई परेशानी नहीं हुई/ })).not.toBeChecked();
  await choose(page, "पता नहीं था कि उन्हें क्या चाहिए");
  // back keeps the answers
  await page.getByRole("button", { name: "← पीछे" }).click();
  await expect(page.getByRole("checkbox", { name: /पैसे इकट्ठा करना/ })).toBeChecked();
  await page.getByRole("button", { name: "आगे · Next →" }).click();
  await choose(page, "😕 काफ़ी");
  await choose(page, "बहुत अच्छा, असली ज़रूरत पता चलेगी");
  await choose(page, "UPI");
  await choose(page, "हाँ, ज़रूर");
  await expect(page.getByTestId("survey-step")).toHaveText("सवाल 10 / 11");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("मुश्किल");
  await choose(page, "कुछ लोगों ने, पर देर से");
  await expect(page.getByTestId("survey-step")).toHaveText("सवाल 11 / 11");
  await page.getByRole("textbox").fill("Shaadi mein hisaab bahut mushkil tha");
  await page.getByRole("button", { name: "आगे · Next →" }).click();

  await expect(page.getByTestId("survey-about")).toBeVisible();
  await page.getByLabel("नाम · Name").fill("Reena");
  await page.getByLabel("राज्य · State").selectOption("rj");
  await page.getByLabel("शहर · City").selectOption("jaipur");
  await expect(page.getByLabel("Phone या Email")).toHaveCount(0); // only after the tick
  await page.getByRole("checkbox").check();
  await page.getByLabel("Phone या Email").fill("12345");
  await page.getByRole("button", { name: "🎁 भेजें · Submit" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "mobile number" })).toBeVisible();
  await page.getByLabel("Phone या Email").fill("+91 98123 45610");
  await page.getByRole("button", { name: "🎁 भेजें · Submit" }).click();
  await expect(page.getByTestId("survey-done")).toContainText("धन्यवाद! आपके जवाब मिल गए।");
  await expect(page.getByTestId("survey-done")).toContainText("1,000 Sparkles");

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("dilo-survey") || "[]"));
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    had_group_gift: "1-2", occasions: ["other", "birthday", "wedding"], other_occasion: "Griha pravesh", organiser: "me",
    coordination: ["whatsapp"], problems: ["collecting", "unknown_wish"], pain: 3, wishlist_feel: "great", money_way: "upi",
    would_use: "yes", hard_times: "late", comment: "Shaadi mein hisaab bahut mushkil tha", name: "Reena", city: "jaipur", wants_gift: true,
    contact: "9812345610", consent_text_version: "v3",
  });

  // one gift per phone number; the count went down
  await page.goto("/survey/");
  await expect(page.getByTestId("gifts-left")).toHaveText("🎁 बचे gift: 99 / 100");
});

test("no group gift: the questions about 'that occasion' are skipped", async ({ page }) => {
  await page.goto("/survey/");
  await page.getByRole("button", { name: "शुरू करें · Start →" }).click();
  await choose(page, "नहीं");
  await expect(page.getByTestId("survey-step")).toHaveText("सवाल 2 / 6");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("wish list");
  await choose(page, "ठीक है");
  await choose(page, "Cash या लिफ़ाफ़ा");
  await choose(page, "शायद, देखकर बताऊँगा");
  await choose(page, "ऐसा मौका नहीं आया");
  await page.getByRole("button", { name: "Skip · आगे →" }).click();
  await page.getByRole("button", { name: "🎁 भेजें · Submit" }).click();
  await expect(page.getByTestId("survey-done")).toContainText("आपकी राय DILO को बेहतर बनाएगी");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("dilo-survey") || "[]"));
  expect(saved[0]).toMatchObject({ had_group_gift: "no", occasions: null, organiser: null, pain: null, hard_times: "never", wants_gift: false, contact: null, name: null, city: null });
});

test("survey: no side-scroll and 44 px tap targets", async ({ page }) => {
  await page.goto("/survey/");
  const check = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const small = await page.locator("main a, main button, main label:has(input)").evaluateAll((els) =>
      els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44 && !e.closest("p, li"); }).map((e) => e.textContent?.trim()),
    );
    expect(small).toEqual([]);
  };
  await check();
  await page.getByRole("button", { name: "शुरू करें · Start →" }).click();
  await expect(page.getByTestId("survey-question")).toBeVisible();
  await check();
});
