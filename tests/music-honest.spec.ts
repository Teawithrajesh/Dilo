import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The music button tells the truth (founder, 26 Dec 2026): "Music on" only once the phone really plays the sound.
// A browser that blocks the sound, or a file that can't load, is said plainly, and one more tap tries again.

/** The browser blocks the first `blocked` play() calls (as a strict phone setting does), then lets them through. */
async function blockFirstPlays(page: Page, blocked: number) {
  await page.addInitScript((n) => {
    const w = window as unknown as { __tries: number };
    w.__tries = 0;
    HTMLMediaElement.prototype.play = function () {
      w.__tries++;
      return w.__tries <= n ? Promise.reject(new DOMException("blocked", "NotAllowedError")) : Promise.resolve();
    };
  }, blocked);
}

test("blocked by the browser: the button says Play music with a note, never Music on; one tap plays it", async ({ page }) => {
  await blockFirstPlays(page, 1);
  await page.goto("/studio/view/?template=royal-heritage");
  await page.getByTestId("inv-open").click();
  const btn = page.getByTestId("inv-music");
  await expect(page.getByTestId("inv-music-note")).toContainText("Browser ने आवाज़ रोक दी। ♪ दबाकर चलाएँ।");
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  await expect(btn).toContainText("Play music");
  await expect(btn).not.toContainText("Music on");
  expect((await new AxeBuilder({ page }).include(".inv-music-wrap").withTags(["wcag2a", "wcag2aa"]).analyze()).violations.map((v) => v.id)).toEqual([]);

  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await expect(btn).toHaveAccessibleName(/Music on.*Wedding Ceremony/);
  await expect(page.getByTestId("inv-music-note")).toHaveCount(0);
  await btn.click();
  await expect(btn).toContainText("Play music");
  await expect(page.getByTestId("inv-music-note")).toHaveCount(0); // paused by the guest: no warning
});

test("the music file can't load: a note with a code; when the internet is back, one tap plays it for real", async ({ page }) => {
  await page.addInitScript(() => { // keep a handle on the real players, to check they really play
    const A = window.Audio, list: HTMLAudioElement[] = ((window as unknown as { __aud: HTMLAudioElement[] }).__aud = []);
    window.Audio = function (src?: string) { const a = new A(src); list.push(a); return a; } as unknown as typeof Audio;
  });
  await page.route(/\/music\/.+\.mp3$/, (r) => r.abort("internetdisconnected"));
  await page.goto("/studio/view/?template=royal-heritage");
  await page.getByTestId("inv-open").click();
  const btn = page.getByTestId("inv-music");
  await expect(page.getByTestId("inv-music-note")).toContainText("Music नहीं चल सका (");
  await expect(page.getByTestId("inv-music-note")).toContainText("Internet देखकर ♪ फिर से दबाएँ।");
  await expect(btn).toContainText("Play music");

  await page.unroute(/\/music\/.+\.mp3$/);
  await btn.click();
  await expect(btn).toContainText("Music on", { timeout: 15_000 });
  await expect(page.getByTestId("inv-music-note")).toHaveCount(0);
  // the browser's real player is running (no fake here): not paused, and the time moves on
  await expect.poll(() => page.evaluate(() => (window as unknown as { __aud: HTMLAudioElement[] }).__aud.some((a) => !a.paused && a.currentTime > 0.3)), { timeout: 10_000 }).toBe(true);
});

test("book designs (Passport) say the same: blocked → note in the footer, one tap → Music on", async ({ page }) => {
  await blockFirstPlays(page, 1);
  await page.goto("/studio/view/?template=wedding-passport");
  await page.getByTestId("inv-open").click();
  await expect(page.getByTestId("pp-book")).toBeVisible();
  const btn = page.getByTestId("inv-music");
  await expect(page.getByTestId("inv-music-note")).toContainText("Browser ने आवाज़ रोक दी");
  await expect(btn).toHaveText("♪ Play music");
  await btn.click();
  await expect(btn).toHaveText("♫ Music on");
  await expect(page.getByTestId("inv-music-note")).toHaveCount(0);
});
