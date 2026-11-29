// DILO never asks for money and never shows payment details. Text people type anywhere in the app
// (celebrations, wishes, messages, profiles, communities) may not contain UPI IDs, payment links or
// bank details — the most common way scams spread in family groups. Email addresses and shopping links are fine.

export const PAYMENT_BLOCKED =
  "DILO पर payment details (UPI ID, bank account, payment link) नहीं डाल सकते। पैसे हमेशा सीधे अपनों को, अपने भरोसे से दें। · Payment details aren't allowed on DILO.";

const RULES: { why: string; re: RegExp }[] = [
  // name@handle with no dot after the handle (raj@okaxis, 98765@ybl) — an email has a dot (raj@gmail.com)
  { why: "UPI ID", re: /[a-z0-9._-]{2,}@[a-z]{2,}\b(?!\.[a-z0-9])/i },
  { why: "UPI link", re: /\bupi:\/\//i },
  { why: "payment link", re: /\b(razorpay\.me|rzp\.io|paytm\.me|paypal\.me|phon\.pe|pay\.google\.com|gpay\.app\.goo\.gl|instamojo\.com|cashfree\.com|payu\.in|buymeacoffee\.com|ko-fi\.com)\b/i },
  { why: "IFSC code", re: /\b[A-Z]{4}0[A-Z0-9]{6}\b/ },
  // a long number that isn't a phone number (11–18 digits) looks like a bank account
  { why: "bank account number", re: /(?<!\d)\d{11,18}(?!\d)/ },
  // a 9+ digit number next to payment words ("GPay 9876543210", "A/c 123456789")
  { why: "payment number", re: /(gpay|google\s*pay|phone\s*pe|phonepe|paytm|bhim|\bupi\b|a\/c|acc(oun)?t\s*(no|number)|ifsc)[^\n]{0,30}?(?<!\d)\d{9,18}(?!\d)|(?<!\d)\d{9,18}(?!\d)[^\n]{0,20}?(gpay|google\s*pay|phone\s*pe|phonepe|paytm|bhim|\bupi\b)/i },
];

/** Returns what kind of payment detail was found, or null when the text is fine. */
export function findPaymentDetails(...texts: (string | undefined | null)[]): string | null {
  for (const t of texts) {
    if (!t) continue;
    const s = t.replace(/[​-‍﻿]/g, ""); // invisible characters people use to dodge filters
    for (const r of RULES) if (r.re.test(s)) return r.why;
  }
  return null;
}
