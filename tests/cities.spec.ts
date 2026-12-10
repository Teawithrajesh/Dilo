import { expect, test, type Page } from "@playwright/test";
import { cityTotals } from "../lib/cities";

async function signInAs(page: Page, full: string) {
  await page.goto("/signin/");
  await page.getByRole("button", { name: new RegExp(`^${full}`) }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page).toHaveURL(/\/home\/$/);
}
const city = (page: Page, name: string) => page.getByTestId("admin-city").filter({ hasText: name });

test("admin: groups by city with what each city needs (counts only, nothing private)", async ({ page }) => {
  await signInAs(page, "DILO Admin");
  await page.getByTestId("admin-card").click();
  await expect(page.getByTestId("admin-cities")).toContainText("2 cities");
  await expect(city(page, "Jaipur")).toContainText("1 group");
  await expect(city(page, "Jaipur").getByTestId("city-demand")).toContainText("1 शादी · Weddings");
  await expect(city(page, "Jaipur").getByTestId("city-demand")).toContainText("1 जन्मदिन · Birthdays");
  await expect(city(page, "Delhi NCR").getByTestId("city-demand")).toContainText("1 सगाई · Engagements");
  // the biggest city comes first; no dreams or amounts on the page
  await expect(page.getByTestId("admin-city").first()).toContainText("Jaipur");
  await expect(page.getByText("Wedding photography")).toHaveCount(0);
  await expect(page.getByTestId("admin-community").filter({ hasText: "Sharma Family" })).toContainText("Jaipur");
});

test("a new group can pick its city; the admin's count updates", async ({ page }) => {
  await signInAs(page, "Priya Sharma");
  await page.getByRole("navigation", { name: "App" }).getByRole("link", { name: /Communities$/ }).click();
  await page.getByRole("link", { name: /New community|Create/ }).first().click();
  await expect(page.getByLabel("शहर · City (optional)")).toBeVisible();
  await expect(page.getByText("ये group किसी search में नहीं दिखेगा")).toBeVisible();
  await page.getByLabel("Community name").fill("Indore Cousins");
  await expect(page.getByLabel("शहर · City (optional)")).toBeDisabled(); // state first
  await page.getByLabel("राज्य · State (optional)").selectOption("mp");
  await page.getByLabel("शहर · City (optional)").selectOption("indore");
  await page.getByRole("button", { name: "Create community" }).click();
  await expect(page).toHaveURL(/\/community\/\?id=/);
  // switch to the admin without a reload (demo data lives in memory)
  await page.getByRole("navigation", { name: "App" }).getByRole("link", { name: /Profile$/ }).click();
  await page.getByRole("button", { name: "Switch demo person" }).click();
  await page.getByRole("button", { name: /^DILO Admin/ }).click();
  await page.getByTestId("admin-card").click();
  await expect(page.getByTestId("admin-cities")).toContainText("3 cities");
  await expect(city(page, "Indore")).toContainText("1 group");
  await expect(city(page, "Indore")).toContainText("No celebrations yet");
});

test("city totals: biggest first, 'Not set' last, next-90-days counted", () => {
  const rows = cityTotals(
    [{ id: "a", city: "pune", members: 3 }, { id: "b", members: 2 }, { id: "c", city: "jaipur", members: 5 }, { id: "d", city: "jaipur", members: 1 }, { id: "e", city: "nope", members: 1 }],
    [{ communityId: "c", kind: "wedding", date: "2027-01-10" }, { communityId: "d", kind: "birthday", date: "2027-06-01" }, { communityId: "a", kind: "birthday", date: "2026-11-01" }],
    "2026-12-03",
  );
  expect(rows.map((r) => r.id)).toEqual(["jaipur", "pune", "unset"]);
  expect(rows[0]).toMatchObject({ communities: 2, members: 6, soon: 1, kinds: { wedding: 1, birthday: 1, engagement: 0, anniversary: 0 } });
  expect(rows[2].communities).toBe(2); // no city + an unknown city both count as "Not set"
  expect(rows[1].soon).toBe(0); // past dates are not "soon"
});

test("every state and UT is in the list, each with its cities and an 'Other city' choice; old city ids still work", async () => {
  const { STATES, CITIES, citiesOf } = await import("../lib/cities");
  expect(STATES.filter((s) => s.id !== "abroad")).toHaveLength(36); // 28 states + 8 union territories
  for (const s of STATES) expect(citiesOf(s.id).length).toBeGreaterThan(0);
  const ids = CITIES.map((c) => c.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(/^[a-z]{2,30}$/); // the database only accepts these
  for (const old of ["jaipur", "delhi", "indore", "pune", "abroad", "other"]) expect(ids).toContain(old);
  expect(citiesOf("rj").map((c) => c.en)).toEqual(expect.arrayContaining(["Jaisalmer", "Bhilwara", "Other city in Rajasthan"]));
});
