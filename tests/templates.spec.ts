import { expect, test } from "@playwright/test";

// Templates page, step 1 (founder's rules T2–T14): Static live with watermarked previews,
// Animated and Premium "Coming Soon". No payment yet (T7).

test.beforeEach(async ({ page }) => { await page.goto("/templates/"); });

test("three categories; Static is live, the other two say Coming Soon", async ({ page }) => {
  await expect(page.getByRole("tab")).toHaveCount(3);
  await expect(page.getByTestId("tab-static")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("tab-animated")).toContainText("Coming Soon");
  await expect(page.getByTestId("tab-premium")).toContainText("Coming Soon");
  await page.getByTestId("tab-animated").click();
  await expect(page.getByTestId("coming-animated")).toBeVisible();
  await expect(page.getByTestId("coming-animated")).not.toContainText("₹");
  await page.getByTestId("tab-premium").click();
  await expect(page.getByTestId("coming-premium")).toContainText("Haldi");
});

test("cards show the watermark and the dilowish.com footer", async ({ page }) => {
  const cards = page.getByTestId("template-grid").getByTestId("static-card");
  await expect(cards).toHaveCount(4); // weddings: Hindu, Muslim, Sikh, Christian
  for (const c of await cards.all()) {
    await expect(c.getByTestId("watermark")).toHaveCount(1);
    await expect(c.getByTestId("card-footer")).toContainText("dilowish.com");
  }
  await expect(page.getByTestId("template-grid")).toContainText("₹299");
  await expect(page.getByTestId("template-grid")).toContainText("+ GST");
});

test("filters: Sikh shows the Punjabi design; birthday shows two", async ({ page }) => {
  await page.getByTestId("com-sikh").click();
  await expect(page.getByTestId("template-grid").locator("li")).toHaveCount(1);
  await page.getByTestId("lang-pa").click();
  const card = page.getByTestId("template-phulkari-rang").getByTestId("static-card");
  await expect(card).toHaveAttribute("lang", "pa");
  await expect(card).toContainText("ੴ");
  await page.getByTestId("occ-birthday").click();
  await page.getByTestId("lang-any").click();
  await expect(page.getByTestId("template-grid").locator("li")).toHaveCount(2);
});

test("preview shows the price with GST before payment, and buying is off", async ({ page }) => {
  await page.getByTestId("template-mangal-kalash").click();
  const dlg = page.getByTestId("template-preview");
  await expect(dlg).toBeVisible();
  await expect(dlg.getByTestId("watermark")).toHaveCount(1);
  await expect(dlg.getByTestId("price-box")).toContainText("₹299");
  await expect(dlg.getByTestId("price-box")).toContainText("₹53.82");
  await expect(dlg.getByTestId("price-total")).toHaveText("₹352.82");
  await expect(dlg.getByTestId("buy-soon")).toBeDisabled();
  await dlg.getByTestId("preview-lang-en").click();
  await expect(dlg.getByTestId("static-card")).toHaveAttribute("lang", "en");
  await page.keyboard.press("Escape");
  await expect(dlg).toHaveCount(0);
});

test("no Urdu script anywhere on the page, and the demo banner stays", async ({ page }) => {
  await page.getByTestId("com-muslim").click();
  await page.getByTestId("template-chandni-mehraab").click();
  const text = await page.locator("body").innerText();
  expect(text).not.toMatch(/[؀-ۿ]/);
  await expect(page.getByText(/DEMO DATA/i).first()).toBeVisible();
});

test("home links to Templates", async ({ page }) => {
  await page.goto("/signin/");
  await page.getByRole("button", { name: /^Priya Sharma/ }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.getByTestId("templates-card").click();
  await expect(page).toHaveURL(/\/templates\/$/);
});

// Step 2: fill in your own details with a live preview; draft stays on this phone.
test("make it yours: typing changes the card live and the draft is kept", async ({ page }) => {
  await page.getByTestId("template-mangal-kalash").click();
  await page.getByTestId("make-it-yours").click();
  await expect(page).toHaveURL(/\/templates\/edit\/\?id=mangal-kalash/);
  const card = page.getByTestId("static-card");
  await expect(card).toHaveAttribute("lang", "hi");
  await page.getByTestId("field-names").fill("प्रिया & राहुल");
  await page.getByTestId("field-venue").fill("राम बाग़, जयपुर");
  await expect(card).toContainText("प्रिया & राहुल");
  await expect(card).toContainText("राम बाग़, जयपुर");
  await expect(card.getByTestId("watermark")).toHaveCount(1);
  await expect(page.getByTestId("draft-status")).toContainText("Saved on this phone");
  await expect(page.getByTestId("buy-soon")).toBeDisabled();
  await expect(page.getByTestId("price-total")).toHaveText("₹352.82");

  await page.reload();
  await expect(page.getByTestId("static-card")).toContainText("प्रिया & राहुल");
  // English has its own draft; Hindi is untouched.
  await page.getByTestId("edit-lang-en").click();
  await expect(page.getByTestId("static-card")).toContainText("Ananya & Vivaan");
  await page.getByTestId("edit-lang-hi").click();
  await page.getByTestId("reset-sample").click();
  await expect(page.getByTestId("static-card")).toContainText("अनन्या & विवान");
});

test("editor: long text stays inside the card, unknown design shows a way back", async ({ page }) => {
  await page.goto("/templates/edit/?id=golden-toast");
  await page.getByTestId("field-names").fill("W".repeat(60));
  await expect(page.getByTestId("field-names")).toHaveValue("W".repeat(40));
  const fits = await page.getByTestId("static-card").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [...el.querySelectorAll(".tc-body p")].every((p) => { const b = p.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; });
  });
  expect(fits).toBe(true);
  await page.goto("/templates/edit/?id=nope");
  await expect(page.getByText("This design was not found.")).toBeVisible();
});

// A public front door for invitations, reachable without signing in.
test("welcome → Invitation cards → designs and studio, no sign-in", async ({ page }) => {
  await page.goto("/welcome/");
  await page.getByTestId("welcome-invitations").click();
  await expect(page).toHaveURL(/\/invitations\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Invitation cards");
  await page.getByTestId("go-templates").click();
  await expect(page.getByTestId("static-panel")).toBeVisible();
  await page.goto("/invitations/");
  await page.getByTestId("go-studio").click();
  await expect(page).toHaveURL(/\/studio\/$/);
  await expect(page.getByTestId("use-royal-heritage")).toBeVisible();
});
