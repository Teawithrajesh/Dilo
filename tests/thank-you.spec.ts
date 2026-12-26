import { expect, test, type Page } from "@playwright/test";
import { openFamily } from "./helpers/home";

// "I gave" + automatic thank-you card + memory wall (founder decisions of 5 Dec 2026).

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await openFamily(page);
}
async function switchTo(page: Page, full: string) {
  await tab(page, "Profile").click();
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await expect(page).toHaveURL(/\/home\/$/);
  await openFamily(page);
}
const openDadi = async (page: Page) => { await tab(page, "Home").click(); await page.getByTestId("event-card").filter({ hasText: "Dadi's 75th Birthday" }).first().click(); };
/** A big, noisy 2400×1800 PNG (several MB), like a camera photo. */
async function bigPhoto(page: Page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement("canvas"); c.width = 2400; c.height = 1800;
    const ctx = c.getContext("2d")!; const d = ctx.createImageData(2400, 1800);
    for (let i = 0; i < d.data.length; i++) d.data[i] = (i * 2654435761) % 251;
    ctx.putImageData(d, 0, 0);
    return c.toDataURL("image/png").split(",")[1];
  });
  return { name: "selfie.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") };
}

test("the wish person sees the card on their memory wall, shares it, and thanks each giver", async ({ page }) => {
  await signInAs(page, "Amit Sharma"); // organiser of Dadi's 75th: the card comes to him on Dadi's behalf
  await tab(page, "Profile").click();
  const memory = page.getByTestId("memory").filter({ hasText: "Reading glasses" });
  await expect(memory).toContainText("2 people gave");
  await memory.click();
  await expect(page).toHaveURL(/\/thanks\/\?wish=w4$/);
  await expect(page.getByTestId("thank-card-image")).toHaveAttribute("src", /^data:image\/png;base64,/);
  await expect(page.getByTestId("thank-card-image")).toHaveAttribute("alt", /“Reading glasses” came true with the love of 2 people/);
  await expect(page.getByTestId("giver")).toHaveCount(2);
  await expect(page.getByRole("button", { name: /सबको धन्यवाद भेजो/ })).toBeVisible();
  await expect(page.getByTestId("save-card")).toHaveAttribute("download", "dilo-thank-you.png");
  const personal = page.getByRole("link", { name: "Thank Neha" });
  await expect(personal).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);
  const text = decodeURIComponent((await personal.getAttribute("href"))!.split("text=")[1]);
  expect(text).toContain("Because of you");
  expect(text).not.toContain("Priya"); // a personal note never names the other givers
});

test("a card is private: a giver can't open the wish person's card", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await page.goto("/thanks/?wish=w4");
  await expect(page.getByTestId("card-private")).toContainText("This card is private");
  await expect(page.getByTestId("thank-card")).toHaveCount(0);
  await tab(page, "Profile").click();
  await expect(page.getByTestId("memory-wall")).toContainText("When a wish of yours comes true");
});

test("I gave with a selfie (consent) → wish comes true → the card has the giver's small photo; anonymous shows as a well-wisher", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await openDadi(page);
  await page.getByRole("button", { name: /I gave/ }).click();
  await page.getByLabel("For which wish? (optional)").selectOption({ label: "Family lunch" });
  await expect(page.getByTestId("photo-consent")).toBeDisabled(); // no photo yet
  await page.getByTestId("giver-photo").setInputFiles(await bigPhoto(page));
  await expect(page.getByTestId("photo-consent")).toBeChecked();
  const src = await page.getByTestId("card-photo").locator("img").getAttribute("src");
  expect(src).toMatch(/^data:image\/jpeg;base64,/);
  const bytes = Math.floor(((src!.length - src!.indexOf(",") - 1) * 3) / 4);
  expect(bytes).toBeLessThanOrEqual(200 * 1024); // the photo was made small on the phone
  await page.getByRole("button", { name: "Save · सहेजें" }).click();
  await expect(page.getByTestId("contribution").filter({ hasText: "for Family lunch" }).first()).toBeVisible();

  await page.getByRole("link", { name: "Sharma Family", exact: true }).click();
  await switchTo(page, "Priya Sharma");
  await openDadi(page);
  await page.getByRole("button", { name: /I gave/ }).click();
  await page.getByLabel("For which wish? (optional)").selectOption({ label: "Family lunch" });
  await page.getByText("Show as Anonymous to others").click();
  await expect(page.getByTestId("card-photo")).toHaveCount(0); // anonymous: no photo on the card
  await page.getByRole("button", { name: "Save · सहेजें" }).click();

  await page.getByRole("link", { name: "Sharma Family", exact: true }).click();
  await switchTo(page, "Amit Sharma");
  await openDadi(page);
  await page.getByTestId("wish").filter({ hasText: "Family lunch" }).getByRole("button", { name: "Mark covered" }).click();
  await page.getByRole("link", { name: "Sharma Family", exact: true }).click();
  await tab(page, "Notifications").click();
  const notice = page.getByTestId("notice").filter({ hasText: '"Family lunch" came true!' });
  await notice.getByRole("link").click();
  await expect(page).toHaveURL(/\/thanks\/\?wish=w5$/);
  const givers = page.getByTestId("giver");
  await expect(givers).toHaveCount(2);
  await expect(givers.filter({ hasText: "Neha" }).locator("img")).toHaveCount(1);
  await expect(givers.filter({ hasText: "A well-wisher" })).toContainText("Anonymous");
  await expect(page.getByTestId("thank-card-image")).toHaveAttribute("alt", /Neha, A well-wisher/);
});

test("photo on the card needs the tick: untick it and the card shows the initial", async ({ page }) => {
  await signInAs(page, "Neha Verma");
  await openDadi(page);
  await page.getByRole("button", { name: /I gave/ }).click();
  await page.getByLabel("For which wish? (optional)").selectOption({ label: "Family lunch" });
  await page.getByTestId("giver-photo").setInputFiles(await bigPhoto(page));
  // The photo is made smaller first; only then is the tick switched on. Wait for that, then untick.
  await expect(page.getByTestId("photo-consent")).toBeChecked();
  await page.getByTestId("photo-consent").uncheck();
  await expect(page.getByTestId("photo-consent")).not.toBeChecked();
  await page.getByRole("button", { name: "Save · सहेजें" }).click();
  await page.getByRole("link", { name: "Sharma Family", exact: true }).click();
  await switchTo(page, "Amit Sharma");
  await openDadi(page);
  await page.getByTestId("wish").filter({ hasText: "Family lunch" }).getByRole("button", { name: "Mark covered" }).click();
  await page.getByRole("link", { name: "Sharma Family", exact: true }).click();
  await tab(page, "Profile").click();
  await page.getByTestId("memory").filter({ hasText: "Family lunch" }).click();
  const neha = page.getByTestId("giver").filter({ hasText: "Neha" });
  await expect(neha.locator("img")).toHaveCount(0);
  await expect(neha).toContainText("N");
});
