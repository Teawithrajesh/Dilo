// Static card price (founder's rule T6, 9 Dec 2026): ₹299 + 18% GST, shown before any payment.
// Worked in paise so the numbers are exact. No strikethrough price until there is a genuine earlier price.

export const STATIC_PRICE_PAISE = 29900;
export const GST_RATE_PERCENT = 18;

export function withGst(basePaise: number) {
  const gst = Math.round((basePaise * GST_RATE_PERCENT) / 100);
  return { base: basePaise, gst, total: basePaise + gst };
}

export const rupees = (paise: number) =>
  `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
