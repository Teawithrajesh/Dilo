# Surprise mode + Wish Box + payment details पर रोक

## क्या बनाया?
1. **🎁 Wish Box (Profile में):** हर member कभी भी अपने 8 तक सपने लिख सकता है (birthday / engagement / wedding / anniversary / any time)। Community के लोग इसे Members page पर देख सकते हैं।
2. **🤫 Surprise mode:** celebration बनाते समय "Who is it for?" में member चुनो → "Keep it a surprise" on करो। उसकी Wish Box के सपने chips की तरह दिखते हैं, tap करके dream बना सकते हो।
   - उस इंसान से हर जगह छुपा: Home, community, feed, notifications, wishes, contributions, Dreams spotlight, सीधा link (private wall दिखता है)।
   - Goal पूरा होने का notice भी उसे नहीं जाता (जब तक surprise छुपा है)।
   - बाकी सबको "🤫 Surprise for X! Please don't tell them." notice।
   - **सिर्फ़ organiser** "🎁 Reveal the surprise" दबा सकता है। फिर उस इंसान को notice + confetti वाला "Surprise!" card।
   - अपने लिए surprise नहीं बना सकते; जिसके लिए surprise है वो organiser नहीं बन सकता (owner हो तब भी)।
3. **🛡️ Payment details पर पूरी रोक:** UPI ID (`raj@okaxis`), `upi://` link, payment links (razorpay.me, rzp.io, paytm.me, paypal.me, phon.pe…), IFSC code, bank account number (11–18 अंक), और "GPay/PhonePe/a/c" के साथ 9+ अंकों का नंबर — celebration, dream, wish, wish link, contribution message, profile, community, Wish Box में save नहीं होगा। Email (`raj@gmail.com`), Amazon/Flipkart links, ₹ रकम, आम phone number चलते हैं।
   - लिखते समय ही लाल चेतावनी।
   - Celebration page और invite page पर: "🛡️ DILO कभी पैसे नहीं माँगता…"

## क्यों बनाया?
- अपने लिए माँगना अजीब लगता है → Wish Box + Surprise से परिवार बिना पूछे सही सपना पूरा कर सकता है।
- Family groups में UPI/link वाले scam आम हैं → DILO पर ऐसा कुछ लिखा ही नहीं जा सकता।

## कैसे काम करता है?
- `lib/paymentGuard.ts` — नियम (regex) + `findPaymentDetails()`; store हर save पर जाँचता है।
- `lib/demo/store.tsx` — `forPerson`, `surprise`, `revealedAt`; `hiddenFromMe` से हर list से छुपाना; `revealSurprise`; Wish Box।
- `components/app/SurprisePanel.tsx`, `WishBox.tsx`, `TrustNote.tsx`; `CelebrationForm.tsx` में "Who is it for?"।
- Tests: `tests/surprise-safety.spec.ts` (5 tests × phone + desktop)।

## आगे (Phase 2)
- यही नियम database में भी: events पर `surprise_for` + RLS ("उससे छुपाओ"), और payment details के लिए database check — ताकि app में bug हो तब भी leak न हो।

## आपने क्या सीखा?
- **Privacy by design:** छुपाना हर जगह करना पड़ता है (list, feed, notice, link) — एक जगह भूले तो surprise खुल जाता है, इसलिए हर जगह का test है।
- **Regex:** text में pattern ढूँढने का तरीका (जैसे "@ के बाद dot नहीं" = UPI ID)।
