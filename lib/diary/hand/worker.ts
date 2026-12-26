import { readPage } from "./read";

// My Diary, Step 1: reads the guided page off the main thread, so the screen stays smooth on a phone.
type Msg = { id: number; data: ArrayBuffer; width: number; height: number; rows: Parameters<typeof readPage>[1] };
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Msg>) => void) | null; postMessage: (m: unknown) => void };

ctx.onmessage = (e) => {
  const { id, data, width, height, rows } = e.data;
  try {
    ctx.postMessage({ id, ok: true, result: readPage({ data: new Uint8ClampedArray(data), width, height }, rows) });
  } catch (err) {
    ctx.postMessage({ id, ok: false, error: String(err) });
  }
};
