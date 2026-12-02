"use client";

import { useEffect, useState } from "react";
import { canPromptInstall, dismissInstall, dismissedRecently, isInstalled, onInstallChange, platform, promptInstall, type Platform } from "@/lib/install";

/** A small Home card: "Install DILO". One tap on Android Chrome; simple steps elsewhere. Hides once installed or dismissed. */
export function InstallCard() {
  const [show, setShow] = useState(false);
  const [can, setCan] = useState(false);
  const [plat, setPlat] = useState<Platform>("android");
  const [steps, setSteps] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const update = () => { setCan(canPromptInstall()); if (isInstalled()) setShow(false); };
    setPlat(platform());
    setShow(!isInstalled() && !dismissedRecently());
    update();
    return onInstallChange(update);
  }, []);

  if (!show) return null;

  async function install() {
    if (steps && !can) { dismissInstall(); setShow(false); return; }
    if (can) {
      const r = await promptInstall();
      if (r === "accepted") { setMsg("🎉 DILO install हो गया! अब Home screen से खोलें।"); setTimeout(() => setShow(false), 2500); }
      else setSteps(true);
    } else setSteps(true);
  }

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-violet/30 via-white/[0.04] to-orange/20 p-4" data-testid="install-card" aria-labelledby="install-title">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h2 id="install-title" className="font-display font-bold">📲 DILO को phone में install करें</h2>
          <p className="text-tiny text-white/75">Home screen से एक tap में खुलेगा, app की तरह। · Install DILO like an app.</p>
        </div>
      </div>

      {msg ? (
        <p role="status" className="mt-3 rounded-2xl bg-white/[0.08] px-4 py-3 text-small">{msg}</p>
      ) : steps ? (
        <div className="mt-3 rounded-2xl bg-black/20 p-4 text-small" data-testid="install-steps" data-platform={plat}>
          {plat === "ios" ? (
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Safari में नीचे <b>Share</b> (⬆️ वाला box) दबाएँ।</li>
              <li>नीचे scroll करके <b>“Add to Home Screen”</b> दबाएँ।</li>
              <li>ऊपर दाईं ओर <b>Add</b> दबाएँ। ✅</li>
            </ol>
          ) : plat === "android" ? (
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Browser में ऊपर या नीचे <b>⋮</b> (तीन बिंदु) दबाएँ।</li>
              <li><b>“Install app”</b> या <b>“Add to Home screen”</b> दबाएँ।</li>
              <li><b>Install / Add</b> दबाएँ। ✅</li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>Chrome या Edge में address bar के दाईं ओर <b>install icon</b> (⊕ / 🖥️) दबाएँ।</li>
              <li><b>Install</b> दबाएँ। ✅</li>
            </ol>
          )}
        </div>
      ) : null}

      {!msg && (
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={install} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-white px-5 text-small font-bold text-navy" data-testid="install-btn">
            {can ? "Install करें" : steps ? "समझ गया" : "कैसे install करें?"}
          </button>
          <button type="button" onClick={() => { dismissInstall(); setShow(false); }} className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/20 px-4 text-small font-semibold">
            बाद में
          </button>
        </div>
      )}
    </section>
  );
}
