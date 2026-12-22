"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { authEnabled, getSession } from "@/lib/auth";
import { cloudState, onCloud, startCloud, type CloudState } from "@/lib/biz/cloud";
import { picture } from "@/lib/biz/media";
import { loadFonts, type Img } from "@/lib/biz/paint";
import { photoRefs, type BizInvite } from "@/lib/biz/types";

/** Whose drafts these are. Live site: the signed-in account (sign-in required). Phone build: the demo. */
export function useOwner(): { state: "loading" | "signin" | "ready"; owner: string; live: boolean } {
  const [v, setV] = useState<{ state: "loading" | "signin" | "ready"; owner: string; live: boolean }>({ state: "loading", owner: "", live: false });
  useEffect(() => {
    let on = true;
    if (!authEnabled()) { setV({ state: "ready", owner: "demo", live: false }); return; }
    void getSession().then((s) => { if (on) setV(s ? { state: "ready", owner: s.user.id, live: true } : { state: "signin", owner: "", live: true }); });
    return () => { on = false; };
  }, []);
  return v;
}

/** The DILO account sync (live site, signed in): starts it for this page and re-renders when its state changes. */
export function useCloud(owner: string, live: boolean): CloudState {
  const st = useSyncExternalStore(onCloud, cloudState, cloudState);
  useEffect(() => { if (live && owner) startCloud(owner); }, [live, owner]);
  return st;
}

/** True once the invitation fonts are ready (the canvas can't wait for a font by itself). */
export function useFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => { let on = true; void loadFonts().then(() => on && setReady(true)); return () => { on = false; }; }, []);
  return ready;
}

/** Decoded photos for the invitation, by id. Grows as photos load; never holds a photo that isn't on this device. */
export function useImages(inv: BizInvite | null) {
  const [images, setImages] = useState<Map<string, Img>>(() => new Map());
  const ids = inv ? photoRefs(inv).map((p) => p.ref.id).sort().join(",") : "";
  useEffect(() => {
    let on = true;
    const want = ids ? ids.split(",") : [];
    void Promise.all(want.map(async (id) => [id, await picture(id)] as const)).then((pairs) => {
      if (!on) return;
      setImages((prev) => {
        const next = new Map<string, Img>();
        for (const [id, img] of pairs) if (img) next.set(id, img);
        return next.size === prev.size && [...next].every(([k, v]) => prev.get(k) === v) ? prev : next;
      });
    });
    return () => { on = false; };
  }, [ids]);
  return images;
}

type Hist<T> = { past: T[]; present: T; future: T[] };

/** Undo / redo. Changes with the same `group` made within a second become one step (typing a word = one undo). */
export function useHistory<T>(initial: T) {
  const [h, setH] = useState<Hist<T>>({ past: [], present: initial, future: [] });
  const last = useRef<{ group: string; at: number }>({ group: "", at: 0 });
  const change = useCallback((next: T | ((cur: T) => T), group = "") => {
    setH((cur) => {
      const value = typeof next === "function" ? (next as (c: T) => T)(cur.present) : next;
      if (value === cur.present) return cur;
      const now = Date.now();
      const merge = group && last.current.group === group && now - last.current.at < 1000 && cur.past.length > 0;
      last.current = { group, at: now };
      return { past: merge ? cur.past : [...cur.past, cur.present].slice(-80), present: value, future: [] };
    });
  }, []);
  const undo = useCallback(() => setH((c) => (c.past.length ? { past: c.past.slice(0, -1), present: c.past[c.past.length - 1], future: [c.present, ...c.future] } : c)), []);
  const redo = useCallback(() => setH((c) => (c.future.length ? { past: [...c.past, c.present], present: c.future[0], future: c.future.slice(1) } : c)), []);
  const reset = useCallback((value: T) => { last.current = { group: "", at: 0 }; setH({ past: [], present: value, future: [] }); }, []);
  return { value: h.present, change, undo, redo, reset, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}
