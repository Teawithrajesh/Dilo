/** Shown where money comes up: DILO never asks for money, so a payment request is a warning sign. */
export function TrustNote({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-tiny text-white/80 ${className}`} data-testid="trust-note">
      🛡️ <b>DILO कभी पैसे नहीं माँगता।</b> कोई UPI ID या payment link भेजे, तो पहले फ़ोन करके पक्का करें। · DILO never asks for money.
    </p>
  );
}
