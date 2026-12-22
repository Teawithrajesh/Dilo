import { fmtAmount, fmtDate, fmtTime, label, timeRange, type LabelKey } from "./format";
import type { Flow, Painter, Shape } from "./paint";
import type { Align, ElementId, Person } from "./types";

// Reusable building blocks. Each design composes them with its own sizes, shapes and alignment.
// Rule for every block: if its fields are empty, it draws nothing and takes no space.

const lang = (p: Painter) => p.inv.style.labels;

export function eyebrow(f: Flow, align: Align) {
  return f.text("eyebrow", f.p.inv.event.kind, "eyebrow", "eyebrow", align, { maxLines: 2 });
}

export function title(f: Flow, align: Align, metal = false) {
  return f.text("title", f.p.inv.event.title, "title", "title", align, { maxLines: 3, metal });
}

export function purpose(f: Flow, align: Align) {
  return f.text("purpose", f.p.inv.event.purpose, "purpose", "purpose", align, { maxLines: 3 });
}

/** "Dear Mr. Mehta," + "You are cordially invited to" (+ the recipient's personal message). */
export function greeting(f: Flow, align: Align, between = 6) {
  const p = f.p;
  const name = p.who.name.trim();
  const g = name ? `${(p.who.greeting || "Dear").trim()} ${name},` : "";
  let h = f.text("greeting", g, "greeting", "greeting", align, { maxLines: 2 });
  if (h && p.inv.recipient.line.trim()) { f.gap(between); }
  h += f.text("greeting", p.inv.recipient.line, "line", "greeting", align, { maxLines: 2 });
  return h;
}

export function personalMessage(f: Flow, align: Align) {
  return f.text("greeting", f.p.who.message, "body", "greeting", align, { maxLines: 4 });
}

export type DetailItem = { key: LabelKey; value: string; sub: string };

/** Date, time and venue, as present. */
export function detailItems(p: Painter): DetailItem[] {
  const e = p.inv.event, v = p.inv.venue;
  const out: DetailItem[] = [];
  const date = fmtDate(e.date, lang(p) === "hi" ? "hi" : "en");
  if (date) out.push({ key: "date", value: date, sub: "" });
  const time = timeRange(e.start, e.end);
  const arrival = fmtTime(e.arrival);
  if (time) out.push({ key: "time", value: time, sub: arrival ? `${label("arrival", lang(p))} ${arrival}` : "" });
  else if (arrival) out.push({ key: "arrival", value: arrival, sub: "" });
  const place = [v.address, v.city].filter((s) => s.trim()).join(", ");
  if (v.name.trim() || place) out.push({ key: "venue", value: v.name.trim() || place, sub: v.name.trim() ? place : "" });
  return out;
}

/** "Tea & refreshments 11:30 AM · Lunch 1:00 PM" or "". */
export function scheduleLine(p: Painter): string {
  const e = p.inv.event;
  return ([["tea", e.tea], ["lunch", e.lunch], ["dinner", e.dinner]] as const)
    .filter(([, t]) => fmtTime(t))
    .map(([k, t]) => `${label(k, lang(p))} ${fmtTime(t)}`)
    .join("   ·   ");
}

/** Label + value + sub, stacked, inside [x, x+w]. Returns the height. */
export function cell(p: Painter, it: DetailItem, x: number, y: number, w: number, align: Align, gapAfterLabel = 8) {
  let h = p.text(null, label(it.key, lang(p)), "label", "details", x, y, w, align);
  h += gapAfterLabel * p.fit.g;
  h += p.text(null, it.value, "value", "details", x, y + h, w, align, { maxLines: 3 });
  if (it.sub) { h += 4; h += p.text(null, it.sub, "valueSmall", "details", x, y + h, w, align, { maxLines: 3 }); }
  return h;
}

export type DetailsMode = "columns" | "grid" | "stack" | "list" | "bar";

/** The date/time/venue block in one of five arrangements. */
export function details(f: Flow, mode: DetailsMode, align: Align = "center", o: { labelW?: number; pad?: number } = {}) {
  const p = f.p;
  const items = detailItems(p);
  if (!items.length) return 0;
  const top = f.y;
  if (mode === "columns" || mode === "bar") {
    // One row of up to three cells; when the column is too narrow for three, date + time share a row and the
    // venue gets its own row (so nothing wraps into a tower of short lines).
    const row = (its: DetailItem[]) => {
      const n = its.length, gap = 28, cw = (f.w - gap * (n - 1)) / n;
      const pad = mode === "bar" ? 22 * p.fit.g : 0, y0 = f.y;
      const hs = its.map((it, i) => cell(p, it, f.x + i * (cw + gap), y0 + pad, cw, mode === "bar" ? "left" : align));
      const h = Math.max(...hs) + pad;
      if (p.painting) {
        if (mode === "columns") for (let i = 1; i < n; i++) p.line(f.x + i * (cw + gap) - gap / 2, y0 + 4, f.x + i * (cw + gap) - gap / 2, y0 + h - 4, p.pal.line, 1.5);
        else for (let i = 0; i < n; i++) p.line(f.x + i * (cw + gap), y0, f.x + i * (cw + gap) + cw, y0, p.metal(f.x + i * (cw + gap), cw), 3);
      }
      f.add(h);
    };
    if (items.length === 3 && (f.w - 56) / 3 < 250) { row(items.slice(0, 2)); f.gap(mode === "bar" ? 8 : 22); row(items.slice(2)); }
    else row(items);
  } else if (mode === "grid") {
    const gap = 18, cw = (f.w - gap) / 2, pad = (o.pad ?? 24) * Math.max(0.7, p.fit.g);
    // Venue gets the full width; date and time share a row.
    const short = items.filter((i) => i.key !== "venue"), venue = items.find((i) => i.key === "venue");
    let y = top;
    const card = (x: number, w: number, its: typeof items) =>
      p.dry(() => Math.max(...its.map((it) => cell(p, it, x + pad, y + pad, w - pad * 2, "left")))) + pad * 2;
    if (short.length) {
      const hs = short.map((it, i) => { const x = f.x + i * (cw + gap); const w = short.length === 1 ? f.w : cw; return { x, w, h: card(x, w, [it]) }; });
      const h = Math.max(...hs.map((c) => c.h));
      if (p.painting) for (const c of hs) glass(p, c.x, y, c.w, h);
      if (p.painting) short.forEach((it, i) => cell(p, it, hs[i].x + pad, y + pad, hs[i].w - pad * 2, "left"));
      y += h + gap;
    }
    if (venue) {
      const h = card(f.x, f.w, [venue]);
      if (p.painting) { glass(p, f.x, y, f.w, h); cell(p, venue, f.x + pad, y + pad, f.w - pad * 2, "left"); }
      y += h;
    } else y -= gap;
    f.add(y - top);
  } else if (mode === "stack") {
    items.forEach((it, i) => {
      if (i) {
        f.gap(14);
        if (p.painting) { const cx = f.x + f.w / 2; p.line(cx - 46, f.y, cx - 10, f.y, p.pal.line, 1.2); diamond(p, cx, f.y, 5, p.pal.accent); p.line(cx + 10, f.y, cx + 46, f.y, p.pal.line, 1.2); }
        f.gap(14);
      }
      f.add(cell(p, it, f.x, f.y, f.w, align, 6));
    });
  } else {
    const lw = o.labelW ?? 190;
    items.forEach((it, i) => {
      if (i) f.gap(16);
      const lh = p.text(null, label(it.key, lang(p)), "label", "details", f.x, f.y + 4, lw - 16, "left");
      let vh = p.text(null, it.value, "value", "details", f.x + lw, f.y, f.w - lw, "left", { maxLines: 3 });
      if (it.sub) vh += 2 + p.text(null, it.sub, "valueSmall", "details", f.x + lw, f.y + vh + 2, f.w - lw, "left", { maxLines: 3 });
      f.add(Math.max(lh + 4, vh));
    });
  }
  p.hit("details", f.x - 8, top - 6, f.w + 16, f.y - top + 12);
  const sched = scheduleLine(p);
  if (sched) { f.gap(mode === "list" ? 16 : 18); const y0 = f.y; f.text(null, sched, "valueSmall", "details", mode === "list" ? "left" : align, { maxLines: 3 }); p.hit("details", f.x - 8, y0 - 4, f.w + 16, f.y - y0 + 8); }
  return f.y - top;
}

export function glass(p: Painter, x: number, y: number, w: number, h: number, r = 22) {
  if (!p.fits("card", y, h)) return;
  const c = p.c;
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = p.pal.card; c.fill();
  c.lineWidth = 1.2; c.strokeStyle = p.pal.line; c.stroke(); c.restore();
}

export function diamond(p: Painter, cx: number, cy: number, s: number, color: string | CanvasGradient) {
  if (!p.painting) return;
  const c = p.c;
  c.save(); c.beginPath(); c.moveTo(cx, cy - s); c.lineTo(cx + s, cy); c.lineTo(cx, cy + s); c.lineTo(cx - s, cy); c.closePath(); c.fillStyle = color; c.fill(); c.restore();
}

/** A short ornamental rule: line ◆ line. */
export function rule(f: Flow, width = 180, color?: string) {
  const p = f.p, cx = f.x + f.w / 2;
  if (p.painting) {
    const col = color ?? p.pal.line;
    p.line(cx - width / 2, f.y, cx - 12, f.y, col, 1.4); diamond(p, cx, f.y, 5, p.metal(cx - 6, 12)); p.line(cx + 12, f.y, cx + width / 2, f.y, col, 1.4);
  }
}

export type PeopleStyle = {
  shape: Shape;
  radius?: number;
  /** Photo size of each person when both are shown (equal sizes). */
  two: { w: number; h: number };
  /** Both people: photo above the text (default) or beside it inside each card ("side"). */
  twoMode?: "stack" | "side";
  /** One person: photo above the text ("center") or beside it ("side"). */
  one: "center" | "side";
  oneSize: { w: number; h: number };
  align: Align;
  ring?: "metal" | "line" | "none";
  ringW?: number;
  card?: boolean;
  gap?: number;
};

type Who = { id: "speaker" | "chief"; key: LabelKey; person: Person };

export function people(p: Painter): Who[] {
  const list: Who[] = [{ id: "speaker", key: "speaker", person: p.inv.speaker }, { id: "chief", key: "chief", person: p.inv.chief }];
  return list.filter((w) => w.person.name.trim() || p.img(w.person.photo));
}

function personText(p: Painter, w: Who, x: number, y: number, width: number, align: Align, nameSize?: number) {
  let h = p.text(null, label(w.key, lang(p)), "label", "people", x, y, width, align);
  h += 8 * p.fit.g;
  h += p.text(null, w.person.name, "name", "people", x, y + h, width, align, { maxLines: 2, size: nameSize });
  const line = [w.person.role, w.person.org].filter((s) => s.trim()).join(", ");
  if (line) { h += 4; h += p.text(null, line, "role", "people", x, y + h, width, align, { maxLines: 3 }); }
  return h;
}

function ringOf(p: Painter, st: PeopleStyle, x: number, w: number) {
  return st.ring === "metal" ? p.metal(x, w) : st.ring === "line" ? p.pal.line : undefined;
}

/** Speaker and chief guest: both → two equal columns; one → the single-person layout; none → nothing. */
export function peopleBlock(f: Flow, st: PeopleStyle) {
  const p = f.p, list = people(p);
  if (!list.length) return 0;
  const top = f.y, k = p.fit.p;
  if (list.length === 2 && st.twoMode === "side") {
    const gap = st.gap ?? 24, cw = (f.w - gap) / 2, pad = st.card ? 20 : 0;
    const pw = st.two.w * k, ph = st.two.h * k;
    const cols = list.map((w, i) => {
      const x = f.x + i * (cw + gap), has = !!p.img(w.person.photo);
      const tx = x + pad + (has ? pw + 20 : 0), tw = cw - pad * 2 - (has ? pw + 20 : 0);
      return { w, x, has, tx, tw, th: p.dry(() => personText(p, w, tx, 0, tw, "left")) };
    });
    const inner = Math.max(...cols.map((c) => Math.max(c.has ? ph : 0, c.th)));
    const total = inner + pad * 2;
    if (p.painting) for (const c of cols) {
      if (st.card) glass(p, c.x, top, cw, total);
      if (c.has) p.photo(c.w.id, c.w.person.photo, c.x + pad, top + pad + (inner - ph) / 2, pw, ph, st.shape, st.radius, { ring: ringOf(p, st, c.x, pw), ringW: st.ringW });
      personText(p, c.w, c.tx, top + pad + (inner - c.th) / 2, c.tw, "left");
      p.hit(c.w.id, c.x, top, cw, total);
    }
    f.add(total);
  } else if (list.length === 2) {
    const gap = st.gap ?? 40, cw = (f.w - gap) / 2;
    const pw = Math.min(st.two.w * k, cw), ph = st.two.h * k * (pw / (st.two.w * k));
    const anyPhoto = list.some((w) => p.img(w.person.photo));
    const pad = st.card ? 22 : 0;
    const tops = list.map((w, i) => {
      const x = f.x + i * (cw + gap) + pad, iw = cw - pad * 2;
      const has = !!p.img(w.person.photo);
      const px = st.align === "center" ? x + (iw - pw) / 2 : x;
      const th = p.dry(() => personText(p, w, x, 0, iw, st.align));
      return { w, x, iw, has, px, th };
    });
    const photoH = anyPhoto ? ph + 20 * p.fit.g : 0;
    const colH = Math.max(...tops.map((t) => (t.has || !anyPhoto ? (t.has ? photoH : 0) + t.th : t.th)));
    const total = colH + pad * 2;
    if (p.painting) {
      tops.forEach((t, i) => {
        const cx = f.x + i * (cw + gap);
        if (st.card) glass(p, cx, top, cw, total);
        let y = top + pad;
        if (t.has) { p.photo(t.w.id, t.w.person.photo, t.px, y, pw, ph, st.shape, st.radius, { ring: ringOf(p, st, t.px, pw), ringW: st.ringW }); y += photoH; }
        else if (anyPhoto) y += (colH - t.th) / 2; // text-only column sits in the middle of its neighbour's height
        personText(p, t.w, t.x, y, t.iw, st.align);
        p.hit(t.w.id, cx, top, cw, total);
      });
    }
    f.add(total);
  } else {
    const w = list[0], has = !!p.img(w.person.photo);
    const pw = st.oneSize.w * k, ph = st.oneSize.h * k;
    if (st.one === "side" && has) {
      const pad = st.card ? 24 : 0;
      const tx = f.x + pad + pw + 32, tw = f.w - pad * 2 - pw - 32;
      const th = p.dry(() => personText(p, w, tx, 0, tw, "left", p.tpl.roles.name.size * 1.25));
      const h = Math.max(ph, th) + pad * 2;
      if (p.painting) {
        if (st.card) glass(p, f.x, top, f.w, h);
        p.photo(w.id, w.person.photo, f.x + pad, top + pad + (h - pad * 2 - ph) / 2, pw, ph, st.shape, st.radius, { ring: ringOf(p, st, f.x, pw), ringW: st.ringW });
        personText(p, w, tx, top + (h - th) / 2, tw, "left", p.tpl.roles.name.size * 1.25);
        p.hit(w.id, f.x, top, f.w, h);
      }
      f.add(h);
    } else {
      const px = st.align === "center" ? f.x + (f.w - pw) / 2 : f.x;
      let h = 0;
      if (has) { p.photo(w.id, w.person.photo, px, top, pw, ph, st.shape, st.radius, { ring: ringOf(p, st, px, pw), ringW: st.ringW }); h = ph + 20 * p.fit.g; }
      h += personText(p, w, f.x, top + h, f.w, st.align, p.tpl.roles.name.size * 1.15);
      p.hit(w.id, f.x, top, f.w, h);
      f.add(h);
    }
  }
  return f.y - top;
}

export function hostBlock(f: Flow, align: Align, o: { logo?: "above" | "side" | "none"; label?: boolean } = {}) {
  const p = f.p, hst = p.inv.host;
  const sub = [hst.role, hst.org].filter((s) => s.trim()).join(", ");
  const phone = hst.phone.trim() ? `${label("contact", lang(p))}: ${hst.phone.trim()}` : "";
  const hasLogo = !!p.img(hst.logo) && o.logo !== "none";
  if (!hst.name.trim() && !sub && !phone && !hasLogo) return 0;
  const top = f.y;
  if (hasLogo && (o.logo ?? "above") === "above") { p.logo(hst.logo, f.x, f.y, f.w, 70 * p.fit.p, align); f.add(70 * p.fit.p); f.gap(14); }
  const side = hasLogo && o.logo === "side";
  const tw = side ? f.w - 190 : f.w;
  const t0 = f.y;
  let h = 0;
  if (o.label !== false && (hst.name.trim() || sub)) { h += p.text(null, label("host", lang(p)), "label", "host", f.x, f.y, tw, align); h += 8 * p.fit.g; }
  h += p.text(null, hst.name, "name", "host", f.x, t0 + h, tw, align, { maxLines: 2 });
  if (sub) { h += 4; h += p.text(null, sub, "role", "host", f.x, t0 + h, tw, align, { maxLines: 2 }); }
  if (phone) { h += 4; h += p.text(null, phone, "role", "host", f.x, t0 + h, tw, align); }
  if (side) { const lh = Math.max(h, 80 * p.fit.p); p.logo(hst.logo, f.x + f.w - 170, t0 + (lh - 80 * p.fit.p) / 2, 170, 80 * p.fit.p, "right"); h = lh; }
  f.add(h);
  p.hit("host", f.x - 8, top - 6, f.w + 16, f.y - top + 12);
  return f.y - top;
}

/** Venue description, dress code, RSVP, special instructions and the additional message. */
export function notesBlock(f: Flow, align: Align) {
  const p = f.p, m = p.inv.more, L = lang(p);
  const top = f.y;
  const pairs = [["dress", m.dress], ["rsvp", m.rsvp]].filter(([, v]) => v.trim()) as [LabelKey, string][];
  let any = false;
  const sect = (key: LabelKey | null, text: string, role: "body" | "valueSmall" = "body") => {
    if (!text.trim()) return;
    if (any) f.gap(14);
    any = true;
    if (key) { f.text(null, label(key, L), "label", "notes", align); f.gap(6); }
    f.text(null, text, role, "notes", align, { maxLines: 4 });
  };
  sect("about", p.inv.venue.about);
  if (pairs.length === 2) {
    if (any) f.gap(14);
    any = true;
    const gap = 30, cw = (f.w - gap) / 2;
    const hs = pairs.map(([k, v], i) => {
      const x = f.x + i * (cw + gap);
      let h = p.text(null, label(k, L), "label", "notes", x, f.y, cw, align);
      h += 6 * p.fit.g;
      h += p.text(null, v, "valueSmall", "notes", x, f.y + h, cw, align, { maxLines: 3 });
      return h;
    });
    f.add(Math.max(...hs));
  } else for (const [k, v] of pairs) sect(k, v, "valueSmall");
  sect("notes", m.notes);
  sect(null, m.message);
  if (any) p.hit("notes", f.x - 8, top - 6, f.w + 16, f.y - top + 12);
  return f.y - top;
}

export function extraBlock(f: Flow, o: { shape: Shape; radius?: number; ratio?: number; maxH?: number; ring?: "metal" | "line" | "none"; align?: Align }) {
  const p = f.p, ref = p.inv.extra.photo;
  if (!p.img(ref) || p.hidden.has("extra")) return 0;
  const top = f.y;
  const h = Math.min(f.w / (o.ratio ?? 16 / 9), o.maxH ?? 999) * p.fit.p;
  const w = Math.min(f.w, h * (o.ratio ?? 16 / 9));
  const x = (o.align ?? "center") === "center" ? f.x + (f.w - w) / 2 : f.x;
  p.photo("extra", ref, x, f.y, w, h, o.shape, o.radius, { ring: o.ring === "metal" ? p.metal(x, w) : o.ring === "line" ? p.pal.line : undefined, ringW: 2 });
  f.add(h);
  if (p.inv.extra.caption.trim()) { f.gap(10); f.text("extra", p.inv.extra.caption, "caption", "notes", o.align ?? "center", { maxLines: 2 }); }
  return f.y - top;
}

export const mapOn = (p: Painter) => p.inv.style.qr && !p.hidden.has("qr") && /^https:\/\/\S+$/i.test(p.inv.venue.map.trim());

/** QR code that opens the map link, with "Scan for location". */
export function qrBlock(f: Flow, align: Align, size = 116, light?: string | null) {
  const p = f.p;
  if (!mapOn(p)) return 0;
  const s = size * Math.max(0.8, p.fit.p);
  const lab = label("map", lang(p));
  const tw = Math.min(260, p.lineWidth(lab, "label", "details") + 4);
  const total = s + 18 + tw;
  const x = align === "center" ? f.x + (f.w - total) / 2 : align === "right" ? f.x + f.w - total : f.x;
  p.qr(p.inv.venue.map.trim(), x, f.y, s, p.tpl.dark ? "#111111" : p.pal.ink, light === undefined ? (p.tpl.dark ? "#ffffff" : null) : light);
  const th = p.dry(() => p.text(null, lab, "label", "details", x + s + 18, 0, tw, "left"));
  if (p.painting) p.text(null, lab, "label", "details", x + s + 18, f.y + (s - th) / 2, tw, "left");
  f.add(s);
  return s;
}

export function amountBlock(f: Flow, align: Align, boxed = true) {
  const p = f.p, value = fmtAmount(p.inv.amount.value);
  if (!value) return 0;
  const lab = p.inv.amount.label.trim() || "Expected contribution";
  const lw = p.lineWidth(lab, "label", "details"), vw = p.lineWidth(value, "amount", "details");
  const pad = 22, w = Math.min(f.w, Math.max(lw, vw) + pad * 2);
  const x = align === "center" ? f.x + (f.w - w) / 2 : align === "right" ? f.x + f.w - w : f.x;
  const top = f.y;
  const lh = p.dry(() => p.text(null, lab, "label", "details", x + pad, 0, w - pad * 2, "left"));
  const vh = p.dry(() => p.text(null, value, "amount", "details", x + pad, 0, w - pad * 2, "left"));
  const h = lh + 6 + vh + (boxed ? pad * 1.4 : 0);
  if (p.painting) {
    if (boxed) { const c = p.c; c.save(); c.beginPath(); c.roundRect(x, top, w, h, 16); c.lineWidth = 1.5; c.strokeStyle = p.pal.line; c.stroke(); c.restore(); }
    const y = top + (boxed ? pad * 0.7 : 0);
    p.text(null, lab, "label", "details", x + pad, y, w - pad * 2, align === "center" ? "center" : "left");
    p.text(null, value, "amount", "details", x + pad, y + lh + 6, w - pad * 2, align === "center" ? "center" : "left");
  }
  p.hit("amount", x, top, w, h);
  f.add(h);
  return h;
}

/** "Created with DILO · dilowish.com", the O in DILO's gradient. Small and quiet. Height ≈ 20. */
export function brand(p: Painter, x: number, y: number, w: number, align: Align, color?: string) {
  if (!p.painting) return;
  const c = p.c, r = p.resolve("brand", undefined, color ? { color } : {});
  c.save();
  c.font = r.css;
  if ("letterSpacing" in c) (c as unknown as { letterSpacing: string }).letterSpacing = `${(r.track * r.size).toFixed(2)}px`;
  const parts = ["CREATED WITH ", "DIL", "O", "  ·  DILOWISH.COM"];
  const ws = parts.map((s) => c.measureText(s).width);
  const total = ws.reduce((a, b) => a + b, 0);
  let lx = align === "center" ? x + (w - total) / 2 : align === "right" ? x + w - total : x;
  const base = y + 15;
  // Step aside from the invitation number when it sits on the same line.
  const n = p.reserved;
  if (n && y + 20 > n.y - 4 && y < n.y + n.h + 4 && lx < n.x + n.w + 20 && lx + total > n.x - 20) {
    lx = n.x < p.W / 2 ? n.x + n.w + 24 : Math.min(lx, n.x - 24 - total);
  }
  c.globalAlpha = 0.85;
  parts.forEach((s, i) => {
    if (i === 2) { const g = c.createLinearGradient(lx, 0, lx + ws[i], 0); g.addColorStop(0, "#fd216e"); g.addColorStop(1, "#fe8f02"); c.fillStyle = g; }
    else c.fillStyle = r.color;
    c.fillText(s, lx, base); lx += ws[i];
  });
  c.restore();
}

export function hasAny(...xs: (string | undefined)[]) {
  return xs.some((s) => !!s && !!s.trim());
}

export type { ElementId };
