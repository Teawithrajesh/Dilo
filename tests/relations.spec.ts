import { expect, test, type Page } from "@playwright/test";
import { PAYMENT_BLOCKED } from "../lib/paymentGuard";

const tab = (page: Page, name: string) => page.getByRole("navigation", { name: "App" }).getByRole("link", { name: new RegExp(`${name}$`) });
/** Navigate inside the app without reloading (demo changes live in memory). */
const go = (page: Page, url: string) => page.evaluate((u) => (window as unknown as { next: { router: { push: (x: string) => void } } }).next.router.push(u), url);
async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
async function switchTo(page: Page, full: string) {
  await go(page, "/profile/");
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.waitForURL(/\/(home|onboarding)\/$/);
  if (page.url().includes("/onboarding/")) await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
const member = (page: Page, name: string) => page.getByTestId("member").filter({ hasText: name });

test("private relation label: only I see it, and it shows up in my birthday notice", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await go(page, "/community/members/?id=sharma-family");
  const amit = member(page, "Amit Sharma");
  await amit.getByRole("button", { name: /रिश्ता (जोड़ें|बदलें) · Amit/ }).click();
  await expect(amit.getByTestId("relation-editor")).toContainText("सिर्फ़ आपको दिखेगा");
  await amit.getByRole("button", { name: "देवर" }).count().then(async (n) => {
    // not in the quick list: type it
    expect(n).toBe(0);
  });
  await amit.getByLabel(/या ख़ुद लिखें/).fill("देवर");
  await amit.getByRole("button", { name: "Save" }).click();
  await expect(amit.getByTestId("relation-label")).toHaveText("देवर");

  // the label is used in the birthday notice (demo: Amit's birthday is today and shared)
  await go(page, "/notifications/");
  await expect(page.getByTestId("notice").filter({ hasText: "आज Amit Sharma (देवर) का जन्मदिन है" })).toBeVisible();

  // and when choosing who a celebration is for
  await go(page, "/celebrate/birthday/?community=sharma-family");
  await expect(page.getByLabel("Who is it for?").locator("option", { hasText: "Amit Sharma (देवर)" })).toHaveCount(1);

  // Neha doesn't see Priya's label
  await go(page, "/home/");
  await switchTo(page, "Neha Verma");
  await go(page, "/community/members/?id=sharma-family");
  await expect(member(page, "Amit Sharma").getByTestId("relation-label")).toHaveCount(0);

  // a quick-pick chip works, and Remove clears it
  const priya = member(page, "Priya Sharma");
  await priya.getByRole("button", { name: /रिश्ता (जोड़ें|बदलें) · Priya/ }).click();
  await priya.getByRole("button", { name: "मौसी" }).click();
  await priya.getByRole("button", { name: "Save" }).click();
  await expect(priya.getByTestId("relation-label")).toHaveText("मौसी");
  await priya.getByRole("button", { name: /रिश्ता (जोड़ें|बदलें) · Priya/ }).click();
  await priya.getByRole("button", { name: "Remove" }).click();
  await expect(priya.getByTestId("relation-label")).toHaveCount(0);

  // payment details aren't allowed even here
  await priya.getByRole("button", { name: /रिश्ता (जोड़ें|बदलें) · Priya/ }).click();
  await priya.getByLabel(/या ख़ुद लिखें/).fill("pay priya@okaxis");
  await priya.getByRole("button", { name: "Save" }).click();
  await expect(priya.getByRole("alert")).toContainText(PAYMENT_BLOCKED.slice(0, 30));
});

test("join note: approvers see who the person knows; a missing note is flagged", async ({ page }) => {
  await page.goto("/join/?code=SHARMA7Q");
  await page.getByRole("link", { name: "Sign in to ask to join" }).click();
  await page.getByRole("button", { name: /^Ravi Kumar/ }).click();
  await expect(page).toHaveURL(/\/join\/\?code=SHARMA7Q$/);
  // payment details in the note are refused
  const note = page.getByLabel(/आप यहाँ किसे जानते हैं/);
  await note.fill("GPay 9876543210");
  await expect(page.getByRole("alert").filter({ hasText: PAYMENT_BLOCKED.slice(0, 30) })).toBeVisible();
  await page.getByRole("button", { name: "Request to join" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Request sent" })).toHaveCount(0);
  await note.fill("Priya की भाभी की बहन");
  await page.getByRole("button", { name: "Request to join" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Request sent" })).toBeVisible();

  await go(page, "/home/");
  await switchTo(page, "Priya Sharma");
  await go(page, "/notifications/");
  await expect(page.getByTestId("notice").filter({ hasText: 'Ravi Kumar asked to join Sharma Family: "Priya की भाभी की बहन"' })).toBeVisible();
  await go(page, "/community/members/?id=sharma-family");
  await expect(page.getByTestId("request").filter({ hasText: "Ravi Kumar" }).getByTestId("join-note")).toHaveText("“Priya की भाभी की बहन”");
});

test("a request without a note shows a gentle warning to the approver", async ({ page }) => {
  await signInAs(page, "Ravi Kumar");
  await page.getByTestId("invite-card").getByRole("button", { name: "Request to join" }).click();
  await switchTo(page, "Priya Sharma");
  await go(page, "/community/members/?id=sharma-family");
  await expect(page.getByTestId("request").filter({ hasText: "Ravi Kumar" }).getByTestId("join-note-missing")).toContainText("पक्का कर लें");
});
