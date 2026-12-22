"use client";

import { useEffect, useState } from "react";
import { thumbBlob } from "@/lib/biz/store";

/** The small picture of a saved invitation (made by the editor, kept on this device). */
export function Thumb({ id, updated, landscape, big = false }: { id: string; updated: string; landscape: boolean; big?: boolean }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let url = "", on = true;
    void thumbBlob(id).then((b) => { if (on && b) { url = URL.createObjectURL(b); setSrc(url); } });
    return () => { on = false; if (url) URL.revokeObjectURL(url); };
  }, [id, updated]);
  const size = big ? (landscape ? "h-20 w-[6.25rem]" : "h-[7.5rem] w-24") : landscape ? "h-16 w-20" : "h-24 w-[4.8rem]";
  return (
    <div className={`shrink-0 overflow-hidden rounded-xl bg-white/[0.06] ${size}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="h-full w-full object-cover" />}
    </div>
  );
}
