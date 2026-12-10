"use client";

import { useEffect, useMemo, useState } from "react";
import { isMediaPath, mediaPaths, signMedia, withMedia } from "@/lib/invite/cloud";

/** Short-lived links for the photo PATHS inside `x` (account invitations keep photos in private storage). */
export function useMediaUrls(x: unknown) {
  const key = useMemo(() => mediaPaths(x).sort().join("|"), [x]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!key) return;
    let live = true;
    void signMedia(key.split("|")).then((u) => { if (live) setUrls((o) => ({ ...o, ...u })); });
    return () => { live = false; };
  }, [key]);
  return urls;
}

/** The same value with links in place of photo paths, for showing. On-phone invitations come back unchanged. */
export function useMedia<T>(x: T): T {
  const urls = useMediaUrls(x);
  return useMemo(() => (mediaPaths(x).length ? withMedia(x, urls) : x), [x, urls]);
}

/** For one image: a path becomes its link (empty until it loads); anything else is used as it is. */
export const mediaSrc = (urls: Record<string, string>, v?: string) => (v && isMediaPath(v) ? urls[v] || undefined : v || undefined);
