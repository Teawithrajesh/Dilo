// "Install DILO" support. Chrome/Edge on Android fire `beforeinstallprompt` once, often before the
// Home page mounts, so we catch it early (from RegisterSW) and keep it here until the user taps Install.
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: PromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((f) => f());
export const INSTALL_DISMISS_KEY = "dilo-install-dismissed";
const DISMISS_DAYS = 14;

export function startInstallCapture() {
  if (typeof window === "undefined" || (window as unknown as { __diloInstall?: boolean }).__diloInstall) return;
  (window as unknown as { __diloInstall?: boolean }).__diloInstall = true;
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as PromptEvent; notify(); });
  window.addEventListener("appinstalled", () => { deferred = null; try { localStorage.setItem("dilo-installed", "1"); } catch { /* ignore */ } notify(); });
}
export const canPromptInstall = () => !!deferred;
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!deferred) return "unavailable";
  const e = deferred;
  deferred = null;
  await e.prompt();
  const r = await e.userChoice;
  notify();
  return r.outcome;
}
export function onInstallChange(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }

export function isInstalled() {
  if (typeof window === "undefined") return false;
  try { if (localStorage.getItem("dilo-installed") === "1") return true; } catch { /* ignore */ }
  return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}
export function dismissedRecently(now = Date.now()) {
  try { const t = Number(localStorage.getItem(INSTALL_DISMISS_KEY)); return !!t && now - t < DISMISS_DAYS * 86_400_000; } catch { return false; }
}
export function dismissInstall() { try { localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now())); } catch { /* ignore */ } }

export type Platform = "ios" | "android" | "desktop";
export function platform(): Platform {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== "undefined" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}
