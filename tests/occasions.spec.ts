import { expect, test } from "@playwright/test";
import { templatesFor } from "../lib/invite/templates";

// Creative Studio Phase 4 (14 Dec 2026): engagement, baby shower and griha pravesh, two designs each,
// every one with its own way to open (not a recolour of the wedding designs).

const NEW: Record<string, string> = {
  "forever-pass": "ticket", "sagai-issue": "magazine", "cloud-nine": "clouds",
  "chudi-khanak": "bangles", "nayi-chaabi": "key", "shubh-aangan": "rangoli",
};

test("the three new occasions are open and each shows its designs", async ({ page }) => {
  await page.goto("/invitations/");
  for (const [occ, names] of [[/Engagement/, ["Boarding Pass to Forever", "The Sagai Issue", "Love Story Chat"]], [/Baby Shower/, ["Cloud Nine", "Chudiyon ki Khanak", "Special Delivery"]], [/Griha Pravesh/, ["Nayi Chaabi", "Shubh Aangan"]]] as const) {
    const radio = page.getByRole("radio", { name: occ });
    await expect(radio).toBeEnabled();
    await radio.click();
    const cards = page.getByTestId("studio-design");
    await expect(cards).toHaveCount(names.length);
    for (const n of names) await expect(cards.filter({ hasText: n })).toHaveCount(1);
  }
});

for (const [id, kind] of Object.entries(NEW)) {
  test(`${id}: opens its own way (${kind}) and shows the date, plan, venue and RSVP`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`/studio/view/?template=${id}`);
    await expect(page.locator(`.inv-cover--${kind}`)).toBeVisible();
    await page.getByTestId("inv-open").click();
    await expect(page.locator(`.inv-cover--${kind}`)).toHaveClass(/is-open/);
    await expect(page.locator(`.inv-cover--${kind}`)).toBeHidden({ timeout: 8000 });
    await expect(page.getByTestId("inv-names")).toBeVisible();
    await expect(page.getByTestId("inv-countdown")).toBeVisible();
    expect(await page.getByTestId("inv-event").count()).toBeGreaterThan(1);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/[؀-ۿ]/); // no Urdu/Arabic script (T3)
    expect(text).not.toMatch(/wedding invitation|Bride|Groom/i); // words of the right occasion
    expect(errors).toEqual([]);
  });
}

test("new designs: text colours pass WCAG AA on their backgrounds", () => {
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bad: string[] = [];
  for (const occ of ["engagement", "baby", "griha"]) {
    for (const t of templatesFor(occ)) {
      const p = t.palette;
      for (const [fg, bg] of [["ink", "bg"], ["ink", "paper"], ["muted", "bg"], ["muted", "paper"], ["accent", "bg"], ["accent", "paper"]] as const) {
        const r = ratio(p[fg], p[bg]);
        if (r < 4.5) bad.push(`${t.id}: ${fg} on ${bg} = ${r.toFixed(2)}`);
      }
    }
  }
  expect(bad).toEqual([]);
});

test("builder: the right name fields for each occasion", async ({ page }) => {
  await page.goto("/studio/");
  await page.getByRole("radio", { name: /Griha Pravesh/ }).click();
  await page.getByTestId("use-nayi-chaabi").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page.getByText("Family name · परिवार का नाम")).toBeVisible();
  await expect(page.getByText("Turning (age)")).toHaveCount(0);
  await expect(page.getByText("Groom's name · दूल्हा")).toHaveCount(0);

  await page.goto("/studio/");
  await page.getByRole("radio", { name: /Engagement/ }).click();
  await page.getByTestId("use-forever-pass").click();
  await expect(page.getByTestId("builder-form")).toBeVisible();
  await expect(page.getByText("Her name · उनका नाम")).toBeVisible();
  await expect(page.getByText("His name · उनका नाम")).toBeVisible();
});
