"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hasSession } from "@/lib/auth";
import { backupAvailable, backupOn, deleteBackup, lastSync, setBackupOn, syncNow } from "@/lib/dreamlive/cloud";
import { appConnected, appIntent, appLink, connectApp, disconnectApp, updateWall, WALL, type WallResult } from "@/lib/dreamlive/wall";

// "☁️ Backup & sync" on the DreamLive dashboard (plan step 7). Off until the person turns it on (T23: works without an
// account). Signed in on the live site only; the phone build says where it is available.
// Step 7b: with backup on, "📱 Connect the app" gives the Android app a private link to its wallpaper pictures
// (lib/dreamlive/wall.ts); every sync after that sends the app new pictures when a wallpaper dream changed.

const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-small font-semibold disabled:opacity-40";
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

export function BackupPanel({ onChange }: { onChange: () => void }) {
  const [state, setState] = useState<"none" | "signin" | "off" | "on">("none");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  const [app, setApp] = useState(false);
  const [appBusy, setAppBusy] = useState(false);
  const [appNote, setAppNote] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const auto = useRef(false);

  const leftNote = (w: WallResult) => (w.ok && w.left ? ` Only the first ${WALL.maxDreams} wallpaper dreams go to the app (${w.left} more ${w.left === 1 ? "stays" : "stay"} on the website and in the .zip pack).` : "");

  const sync = async () => {
    setBusy(true); setNote("Syncing…");
    const r = await syncNow();
    if (!r.ok) { setBusy(false); setNote(r.error); return; }
    setLast(lastSync());
    const only = r.phoneOnly ? ` ${r.phoneOnly} photo${r.phoneOnly > 1 ? "s stay" : " stays"} on this phone only (backup keeps up to 20 photos, 250 KB each).` : "";
    setNote((r.sent || r.received ? `✓ Backed up. ${r.sent} sent, ${r.received} brought to this phone.` : "✓ Everything is backed up.") + only);
    if (r.received) onChange();
    // Step 7b: a connected app gets new pictures when a wallpaper dream changed.
    const w = await updateWall();
    setBusy(false);
    setApp(appConnected());
    if (w && !w.ok) setAppNote(w.error);
    else if (w?.changed) setAppNote("📱 New pictures sent to the app. It shows them after its next sync." + leftNote(w));
  };

  const connect = async () => {
    setAppBusy(true); setAppNote("Connecting…"); setLink(null);
    const w = await connectApp();
    setAppBusy(false);
    setApp(appConnected());
    if (!w.ok) { setAppNote(w.error); return; }
    setLink(w.link);
    setAppNote(`✓ Ready: ${w.dreams} ${w.dreams === 1 ? "dream" : "dreams"} for the app.` + leftNote(w));
  };

  const disconnect = async () => {
    setAppBusy(true); setAppNote("Disconnecting…"); setLink(null);
    const r = await disconnectApp();
    setAppBusy(false);
    setApp(appConnected());
    setAppNote(r.ok ? "✓ The app is disconnected: its link no longer works. The app keeps the pictures it already has until you remove them there." : r.error);
  };

  const copy = async () => {
    if (!link) return;
    try { await navigator.clipboard.writeText(appLink(link)); setAppNote("✓ Link copied. In the app, tap “Paste link”."); }
    catch { setAppNote("This browser can't copy. Use “Open in DreamLive app” instead."); }
  };

  useEffect(() => {
    if (!backupAvailable()) return setState("none");
    if (!hasSession()) return setState("signin");
    setLast(lastSync());
    setApp(appConnected());
    setState(backupOn() ? "on" : "off");
    // Sync once when the dashboard opens, so edits from another phone show up.
    if (backupOn() && !auto.current) { auto.current = true; void sync(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const box = (children: React.ReactNode) => (
    <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-5" aria-labelledby="dl-backup-h" data-testid="dl-backup">
      <h2 id="dl-backup-h" className="font-display text-heading font-bold">☁️ Backup & sync · बैकअप</h2>
      {children}
    </section>
  );

  if (state === "none") return box(<p className="mt-1 text-small text-white/80" data-testid="dl-backup-none">On dilowish.com you can sign in to back up your dreams, see them on every phone and connect the DreamLive Android app to your account. In this test version everything stays on this phone.</p>);
  if (state === "signin") return box(<>
    <p className="mt-1 text-small text-white/80">Your dreams are only on this phone. Sign in to keep a private backup and see them on your other phones too.</p>
    <Link href="/login/?next=/dreamlive/" className={`${pill} mt-3 bg-white text-navy`} data-testid="dl-backup-signin">Sign in to back up</Link>
  </>);
  if (state === "off") return box(<>
    <p className="mt-1 text-small text-white/80">Turn on backup to save your dreams in your DILO account: titles, dates, notes (including the private “why” and amount) and photos. Only you can see them. You can delete the backup any time.</p>
    <button type="button" className={`${pill} mt-3 bg-white text-navy`} disabled={busy} onClick={() => { setBackupOn(true); setState("on"); void sync(); }} data-testid="dl-backup-on">Turn on backup</button>
    {note && <p role="status" className="mt-3 text-small" data-testid="dl-sync-note">{note}</p>}
  </>);
  return box(<>
    <p className="mt-1 text-small text-white/80" data-testid="dl-backup-status">Backup is on. {last ? `Last synced ${when(last)}.` : "Not synced yet."} Open this page on your other phone (signed in) to get the same dreams.</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={`${pill} bg-white text-navy`} disabled={busy} onClick={() => void sync()} data-testid="dl-sync">{busy ? "Syncing…" : "Sync now"}</button>
      <button type="button" className={pill} disabled={busy} onClick={() => { setBackupOn(false); setState("off"); setNote("Backup is off. Your backup stays in your account until you delete it."); }} data-testid="dl-backup-off">Turn off</button>
      {!ask
        ? <button type="button" className={pill} disabled={busy} onClick={() => setAsk(true)} data-testid="dl-backup-delete">Delete my backup</button>
        : <span className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm delete backup">
            <span className="text-small">Delete the backup from your account? (Dreams on this phone stay. A connected app is disconnected.)</span>
            <button type="button" className={`${pill} border-transparent bg-pink-deep`} onClick={async () => { setAsk(false); setBusy(true); const r = await deleteBackup(); setBusy(false); if (r.ok) { setState("off"); setApp(false); setLink(null); setAppNote(""); setNote("✓ Backup deleted from your account. Your dreams are still on this phone."); } else setNote(r.error); }} data-testid="dl-backup-delete-yes">Yes, delete</button>
            <button type="button" className={pill} onClick={() => setAsk(false)}>No</button>
          </span>}
    </div>
    {note && <p role="status" className="mt-3 text-small" data-testid="dl-sync-note">{note}</p>}

    <div className="mt-5 border-t border-white/10 pt-4" data-testid="dl-app">
      <h3 className="text-body font-semibold">📱 DreamLive Android app · ऐप जोड़ें</h3>
      {app
        ? <p className="mt-1 text-small text-white/80" data-testid="dl-app-status">✓ The app is connected to your account. When a wallpaper dream changes, the next sync here sends it new pictures.</p>
        : <>
            <p className="mt-1 text-small text-white/80">Connect the app to your account, and it gets your wallpaper pictures by itself: when you open it, when you tap “Sync now” in the app, and once a day on Wi-Fi. No password in the app. Do this on the phone where the app is.</p>
            <p className="mt-1 text-small text-white/70">Only the wallpaper pictures of up to {WALL.maxDreams} dreams go to the app, never your notes, amount, “why” or personal photo.</p>
          </>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={`${pill} ${app ? "" : "bg-white text-navy"}`} disabled={busy || appBusy} onClick={() => void connect()} data-testid="dl-app-connect">{appBusy ? "Please wait…" : app ? "Connect again (new link)" : "📱 Connect the app"}</button>
        {app && <button type="button" className={pill} disabled={busy || appBusy} onClick={() => void disconnect()} data-testid="dl-app-disconnect">Disconnect the app</button>}
      </div>
      {link && (
        <div className="mt-3 rounded-2xl border border-gold/40 bg-white/[0.04] p-4" data-testid="dl-app-link">
          <p className="text-small">Now open the DreamLive app with this link. Keep the link private, like a password: it shows your wallpaper pictures.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={appIntent(link)} className={`${pill} bg-white text-navy`} data-testid="dl-app-open">Open in DreamLive app</a>
            <button type="button" className={pill} onClick={() => void copy()} data-testid="dl-app-copy">Copy link</button>
          </div>
        </div>
      )}
      {appNote && <p role="status" className="mt-3 text-small" data-testid="dl-app-note">{appNote}</p>}
    </div>
  </>);
}
