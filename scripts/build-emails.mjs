// Builds the welcome email (HTML + plain text, English + Hindi) from lib/welcomeLetter.ts,
// so the app and the email always say the same thing.
// Run: node --experimental-strip-types scripts/build-emails.mjs
import { writeFileSync } from "node:fs";
import { welcomeLetter } from "../lib/welcomeLetter.ts";

const NAME = "{{first_name}}"; // filled in by the email service (Phase 2)
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const GOLD = "#6f5428", INK = "#2b2118", PAGE = "#f8f1e6", LINE = "#c9a36a", NAVY = "#121f5c";
const LOGO = "https://dilowish.com/brand/dilo-logo.png"; // served by the site; emails need a full address

for (const lang of ["en", "hi"]) {
  const l = welcomeLetter(NAME, lang);
  const font = lang === "hi" ? "'Noto Sans Devanagari','Mangal',Arial,sans-serif" : "Georgia,'Times New Roman',serif";
  const p = (t, extra = "") => `<p style="margin:0 0 14px;font-family:${font};font-size:16px;line-height:1.7;color:${INK};${extra}">${esc(t)}</p>`;
  const h2 = (t) => `<p style="margin:6px 0 8px;padding-bottom:4px;border-bottom:1px solid ${LINE};font-family:Arial,sans-serif;font-size:12px;font-weight:bold;letter-spacing:${lang === "hi" ? 0 : 2}px;${lang === "hi" ? "" : "text-transform:uppercase;"}color:${GOLD};">${esc(t)}</p>`;
  const meaning = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 10px;"><tr>${l.meaning.parts.map((m) => `<td width="33%" valign="top" style="padding:10px 6px;border:1px solid ${LINE};border-radius:10px;text-align:center;background:#ffffff;">
<p style="margin:0;font-family:Georgia,serif;font-size:24px;font-weight:bold;color:${m.word === "Wish" ? GOLD : INK};">${m.word}</p>
<p style="margin:6px 0 0;font-family:${lang === "hi" ? font : "Arial,sans-serif"};font-size:13px;line-height:1.5;color:${INK};">${esc(m.text)}</p></td>`).join("")}</tr></table>`;
  const html = `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(l.subject)}</title></head>
<body style="margin:0;padding:0;background:#0a1440;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a1440;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${PAGE};border:2px solid ${LINE};border-radius:16px;">
<tr><td style="padding:28px 28px 8px;">
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="background:${NAVY};border:2px solid ${LINE};border-radius:50%;width:84px;height:84px;text-align:center;vertical-align:middle;"><img src="${LOGO}" alt="DILO Wish" width="52" style="width:52px;height:auto;border:0;"></td></tr></table>
<p style="margin:8px 0 18px;text-align:center;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${GOLD};">Together, We Make Dreams Come True</p>
<p style="margin:0 0 18px;text-align:center;font-family:${font};font-size:24px;font-weight:bold;color:${INK};">${esc(l.subject)}</p>
${p(l.greeting, "font-weight:bold;")}
${l.paragraphs.map((t) => p(t)).join("\n")}
${h2(l.meaning.heading)}
${meaning}
${p(l.meaning.line, `font-style:italic;text-align:center;color:${GOLD};`)}
${l.sections.map((sec) => `${h2(sec.heading)}
${sec.note ? p(sec.note) : `<ul style="margin:0 0 14px;padding-left:22px;">${(sec.items ?? []).map((it) => `<li style="margin:0 0 6px;font-family:${font};font-size:16px;line-height:1.6;color:${INK};">${it.title ? `<strong>${esc(it.title)}:</strong> ` : ""}${esc(it.text)}</li>`).join("")}</ul>`}`).join("\n")}
${l.closing.map((t) => p(t)).join("\n")}
<p style="margin:8px 0 0;font-family:${font};font-size:16px;color:${INK};">${esc(l.signoff[0])}</p>
<p style="margin:6px 0 0;font-family:${font};font-size:19px;font-weight:bold;color:${INK};">${esc(l.signoff[1])}</p>
<p style="margin:2px 0 26px;font-family:Arial,sans-serif;font-size:13px;color:#5c4630;">${esc(l.signoff[2])}</p>
</td></tr>
</table>
<p style="margin:16px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#c9cde0;">You're getting this because you joined DILO Wish. Your community is private and DILO Wish never handles money.</p>
</td></tr>
</table>
</body>
</html>
`;
  const text = [
    l.greeting, "", ...l.paragraphs.flatMap((t) => [t, ""]),
    l.meaning.heading.toUpperCase(), ...l.meaning.parts.map((m) => `- ${m.word}: ${m.text}`), l.meaning.line, "",
    ...l.sections.flatMap((sec) => [sec.heading.toUpperCase(), ...(sec.note ? [sec.note] : (sec.items ?? []).map((it) => `- ${it.title ? `${it.title}: ` : ""}${it.text}`)), ""]),
    ...l.closing.flatMap((t) => [t, ""]), ...l.signoff,
  ].join("\n") + "\n";
  writeFileSync(new URL(`../emails/welcome.${lang}.html`, import.meta.url), html);
  writeFileSync(new URL(`../emails/welcome.${lang}.txt`, import.meta.url), `Subject: ${l.subject}\n\n${text}`);
  console.log(`emails/welcome.${lang}.html + .txt`);
}
