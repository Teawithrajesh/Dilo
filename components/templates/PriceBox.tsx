import { STATIC_PRICE_PAISE, rupees, withGst } from "@/lib/templates/price";

// Price shown in full, with GST, before any payment (founder's rules T4, T6, T8, T10).
// No payment is taken yet: the payment method is still open (T7).
const price = withGst(STATIC_PRICE_PAISE);

export function PriceBox() {
  return (
    <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.05] p-5" data-testid="price-box">
      <h2 className="font-display font-bold">Price · कीमत</h2>
      <dl className="mt-3 space-y-1.5 text-small">
        <div className="flex justify-between"><dt>Card (1 card, 1 occasion)</dt><dd>{rupees(price.base)}</dd></div>
        <div className="flex justify-between text-white/75"><dt>GST 18%</dt><dd>{rupees(price.gst)}</dd></div>
        <div className="flex justify-between border-t border-white/10 pt-2 font-display font-bold"><dt>Total you pay</dt><dd data-testid="price-total">{rupees(price.total)}</dd></div>
      </dl>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-small text-white/75">
        <li>Your names, date and place; no &ldquo;SAMPLE&rdquo; mark.</li>
        <li>When you download or share, the card is locked. One correction is allowed within 24 hours.</li>
        <li>No refund after download or share. A refund only if the card fails to open, or a technical fault isn&apos;t fixed within 48 hours.</li>
      </ul>
      <button type="button" disabled className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-white/15 font-display font-bold text-white/70" data-testid="buy-soon">
        Buying opens soon · ख़रीदारी जल्द
      </button>
      <p className="mt-2 text-center text-tiny text-white/60">No payment is taken in this version. A GST invoice will come with every purchase.</p>
    </section>
  );
}
