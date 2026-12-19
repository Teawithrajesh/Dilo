"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { hasSession } from "@/lib/auth";
import { backupAvailable, backupOn, deleteBackup, lastSync, setBackupOn, syncNow } from "@/lib/dreamlive/cloud";

// "☁️ Backup & sync" on the DreamLive dashboard (plan step 7). Off until the person turns it on (T23: works without an
// account). Signed in on the live site only; the phone build says where it is available.

const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-small font-semibold disabled:opacity-40";
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

export function BackupPanel({ onChange }: { onChange: () => void }) {
  const [state, setState] = useState<"none" | "signin" | "off" | "on">("none");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [last, setLast] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  const auto = useRef(false);

  const sync = async () => {
    setBusy(true); setNote("Syncing…");
    const r = await syncNow();
    setBusy(false);
    if (!r.ok) { setNote(r.error); return; }
    setLast(lastSync());
    const only = r.phoneOnly ? ` ${r.phoneOnly} photo${r.phoneOnly > 1 ? "s stay" : " stays"} on this phone only (backup keeps up to 20 photos, 250 KB each).` : "";
    setNote((r.sent || r.received ? `✓ Backed up. ${r.sent} sent, ${r.received} brought to this phone.` : "✓ Everything is backed up.") + only);
    if (r.received) onChange();
  };

  useEffect(() => {
    if (!backupAvailable()) return setState("none");
    if (!hasSession()) return setState("signin");
    setLast(lastSync());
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

  if (state === "none") return box(<p className="mt-1 text-small text-white/80" data-testid="dl-backup-none">On dilowish.com you can sign in to back up your dreams and see them on every phone. In this test version everything stays on this phone.</p>);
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
            <span className="text-small">Delete the backup from your account? (Dreams on this phone stay.)</span>
            <button type="button" className={`${pill} border-transparent bg-pink-deep`} onClick={async () => { setAsk(false); setBusy(true); const r = await deleteBackup(); setBusy(false); if (r.ok) { setState("off"); setNote("✓ Backup deleted from your account. Your dreams are still on this phone."); } else setNote(r.error); }} data-testid="dl-backup-delete-yes">Yes, delete</button>
            <button type="button" className={pill} onClick={() => setAsk(false)}>No</button>
          </span>}
    </div>
    {note && <p role="status" className="mt-3 text-small" data-testid="dl-sync-note">{note}</p>}
  </>);
}
