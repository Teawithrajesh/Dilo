"use client";

import { useId, useState } from "react";
import { PHOTO_INPUT_MAX_BYTES, PHOTO_TYPES, compressPhoto } from "@/lib/image";

/**
 * A button that picks one image, shrinks it on the phone to under 200 KB (≈ 150 KB),
 * and hands back a local data: link. Nothing is uploaded in the demo.
 */
export function ImagePick({
  label,
  onPick,
  className = "",
  testId,
  children,
  size,
}: {
  label: string;
  onPick: (url: string) => void;
  className?: string;
  testId?: string;
  children: React.ReactNode;
  /** Bigger limits for a design that needs them (e.g. DREAM_PHOTO); default under 200 KB. */
  size?: { maxSide: number; max: number; target: number };
}) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  async function change(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setError("Please choose a JPG, PNG or WebP image.");
    if (file.size > PHOTO_INPUT_MAX_BYTES) return setError("That image is over 25 MB. Please choose a smaller one.");
    setError(null);
    setBusy(true);
    try {
      onPick(size ? await compressPhoto(file, size.maxSide, size.max, size.target) : await compressPhoto(file));
    } catch {
      setError("This photo couldn't be opened. Please try another one.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <label htmlFor={id} aria-label={label} className={`cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-white ${className}`}>
        {children}
        <input id={id} data-testid={testId} type="file" accept={PHOTO_TYPES.join(",")} onChange={change} className="sr-only" disabled={busy} />
      </label>
      {busy && <span role="status" className="mt-2 block text-small text-white/70">Making the photo smaller…</span>}
      {error && <span role="alert" className="mt-2 block text-small text-[#ffd0da]">{error}</span>}
    </>
  );
}
