import { expect, test } from "@playwright/test";
import { OCCASIONS } from "../lib/invite/occasions";
import { TEMPLATES } from "../lib/invite/templates";

// The DILO promo invitation (14 Dec 2026): opens like an envelope, lists every occasion and design,
// shows real (tappable) invitations, a WhatsApp share link, the founder's closing line and feedback.

test("the promo invitation opens and shows everything the founder asked for", async ({ page }) => {
  await page.goto("/nimantran/");
  await expect(page.getByTestId("nim-intro")).toBeVisible();
  await page.getByTestId("nim-open").click();
  await expect(page.getByTestId("nim-intro")).toHaveCount(0, { timeout: 5000 });

  // Free, with no "limited time" or "will be paid later" wording (founder's rule).
  await expect(page.getByTestId("nim-free")).toContainText("free");
  const text = (await page.getByTestId("nimantran").innerText()).toLowerCase();
  for (const bad of ["limited time", "कुछ समय", "बाद में", "paid", "for now", "फ़िलहाल"]) expect(text).not.toContain(bad);

  // Every ready occasion, with every design name.
  for (const o of OCCASIONS.filter((x) => x.ready)) {
    const box = page.getByTestId(`nim-occ-${o.id}`);
    await expect(box).toContainText(o.hi);
    for (const t of TEMPLATES.filter((x) => x.occasion === o.id)) await expect(box).toContainText(t.name);
  }

  // Real invitations, not pictures: the renderer runs and one can be opened.
  const live = page.getByTestId("nim-rail").getByTestId("invitation");
  await expect(live).toHaveCount(6);
  await live.first().getByTestId("inv-open").click();

  // WhatsApp link: encoded message with the occasions and the page link.
  const href = await page.getByTestId("nim-whatsapp").getAttribute("href");
  expect(href).toMatch(/^https:\/\/wa\.me\/\?text=/);
  const msg = decodeURIComponent(href!.split("text=")[1]);
  for (const w of ["शादी", "सगाई", "जन्मदिन", "गोद भराई", "गृह प्रवेश", "https://dilowish.com/nimantran/", "experience"]) expect(msg).toContain(w);

  await expect(page.getByTestId("nim-closing")).toContainText("अपनों को जो भी मैसेज लिखना हो, लिखिए।");
  await expect(page.getByTestId("nim-closing")).toContainText("अपनों की ख़ुशी के लिए invitation card बनाइए।");
  await expect(page.getByTestId("nim-feedback")).toContainText("experience");
  await expect(page.getByTestId("nim-feedback-link")).toHaveAttribute("href", "/feedback/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
